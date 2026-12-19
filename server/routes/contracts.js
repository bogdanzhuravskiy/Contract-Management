const express = require("express");
const db = require("../db");
const { sendCsv, formatDate } = require("../csv");
const { IS_PAYABLE, IS_ENDING, PAID, OVERDUE } = require("../debt");
const { addRecord, getChanges } = require("../history");
const { getRange, readPage, readAll } = require("../list");
const { getSchedule, saveSchedule, rescaleSchedule } = require("../schedule");
const transaction = require("../transaction");
const {
  NOTE_LENGTH,
  ApiError,
  text,
  optional,
  required,
  oneOf,
  date,
  money,
  formatMoney,
} = require("../validate");

const router = express.Router();

const NUMBER_LENGTH = 30;
// Більші номери, введені вручну, не впливають на автоматичну нумерацію
const MAX_AUTO_NUMBER = 999999;

const STATUSES = {
  draft: "Чернетка",
  active: "Чинний",
  completed: "Виконаний",
  cancelled: "Розірваний",
};

// LEFT JOIN: SQLite пропускає таблиці, які не потрібні для запиту
const TABLES = "contracts k LEFT JOIN clients c ON c.id = k.client_id";

const SELECT_CONTRACTS = `
  SELECT k.*, c.name AS client_name, ${PAID} AS paid, ${OVERDUE} AS overdue FROM ${TABLES}
`;

const BALANCE = `CASE WHEN ${IS_PAYABLE} THEN k.amount - ${PAID} ELSE 0 END`;

const SORTS = {
  number: "sort_key(k.number)",
  clientName: "sort_key(c.name)",
  subject: "sort_key(k.subject)",
  endDate: "k.end_date",
  amount: "k.amount",
  balance: BALANCE,
  status: "k.status",
};

const toContract = (row) => ({
  id: row.id,
  number: row.number,
  clientId: row.client_id,
  clientName: row.client_name,
  subject: row.subject,
  amount: row.amount / 100,
  paid: row.paid / 100,
  balance: (row.amount - row.paid) / 100,
  overdue: row.overdue / 100,
  startDate: row.start_date,
  endDate: row.end_date,
  status: row.status,
  note: row.note,
});

const findRow = (id) => {
  const row = db.prepare(`${SELECT_CONTRACTS} WHERE k.id = ?`).get(id);
  if (!row) throw new ApiError(404, "Договір не знайдено");
  return row;
};

// Наступний вільний номер у межах року: Д-2026/001, Д-2026/002...
const nextNumber = (year) => {
  const prefix = `Д-${year}/`;
  const { last } = db
    .prepare(
      `SELECT MAX(value) AS last
       FROM (SELECT CAST(SUBSTR(number, ?) AS INTEGER) AS value FROM contracts WHERE number LIKE ?)
       WHERE value < ?`
    )
    .get(prefix.length + 1, `${prefix}%`, MAX_AUTO_NUMBER);
  return prefix + String((last || 0) + 1).padStart(3, "0");
};

const readContract = (body = {}, current = null) => {
  const client = db.prepare("SELECT id FROM clients WHERE id = ?").get(Number(body.clientId));
  if (!client) throw new ApiError(400, "Оберіть клієнта");

  const subject = required(body.subject, "Предмет договору");
  const amount = money(body.amount, "Сума");
  const startDate = date(body.startDate, "Дата початку");
  const endDate = date(body.endDate, "Дата завершення");
  const status = oneOf(body.status, Object.keys(STATUSES), "Статус");

  if (endDate < startDate) {
    throw new ApiError(400, "Дата завершення не може бути раніше дати початку");
  }
  if (current && amount < current.paid) {
    throw new ApiError(409, `Сума не може бути меншою за вже сплачену: ${formatMoney(current.paid)}`);
  }
  if (current && current.paid > 0 && status === "draft") {
    throw new ApiError(409, "Договір із платежами не можна повернути у чернетки");
  }

  const note = optional(body.note, "Примітка", NOTE_LENGTH);
  const number =
    optional(body.number, "Номер", NUMBER_LENGTH) ||
    current?.number ||
    nextNumber(startDate.slice(0, 4));
  const same = db.prepare("SELECT id FROM contracts WHERE number = ?").get(number);
  if (same && same.id !== current?.id) {
    throw new ApiError(409, `Договір з номером ${number} вже існує`);
  }

  return [number, client.id, subject, amount, startDate, endDate, status, note];
};

// Третє значення позначає поля, які рахуються автоматично
const CSV_COLUMNS = [
  ["Номер", (contract) => contract.number],
  ["Клієнт", (contract) => contract.clientName],
  ["Предмет", (contract) => contract.subject],
  ["Дата початку", (contract) => formatDate(contract.startDate)],
  ["Дата завершення", (contract) => formatDate(contract.endDate)],
  ["Статус", (contract) => STATUSES[contract.status]],
  ["Сума", (contract) => contract.amount],
  ["Сплачено", (contract) => contract.paid, true],
  ["Залишок", (contract) => contract.balance, true],
  ["Прострочено", (contract) => contract.overdue, true],
  ["Примітка", (contract) => contract.note],
];

const getListOptions = (query) => {
  const search = text(query.search).toLowerCase();
  const { clientId, status, payable, overdue, ending } = query;
  const endTo = text(query.endTo);

  const conditions = [
    ...getRange(query.amount, "k.amount", 100),
    ...getRange(query.balance, BALANCE, 100),
  ];
  if (endTo) conditions.push(["k.end_date <= ?", endTo]);
  if (clientId) conditions.push(["k.client_id = ?", Number(clientId)]);
  if (Object.hasOwn(STATUSES, status || "")) conditions.push(["k.status = ?", status]);
  if (search) {
    conditions.push(["has_text(k.number || ' ' || c.name || ' ' || k.subject, ?)", search]);
  }
  // Договори, за якими ще можна внести платіж
  if (payable) conditions.push([`${IS_PAYABLE} AND k.amount - ${PAID} > ?`, 0]);

  if (overdue) conditions.push([`${OVERDUE} > ?`, 0]);
  if (ending) conditions.push([IS_ENDING]);

  return {
    from: TABLES,
    id: "k.id",
    select: SELECT_CONTRACTS,
    conditions,
    sorts: SORTS,
    defaultOrder: "k.id DESC",
    query,
  };
};

const describeSchedule = (schedule) =>
  schedule
    .map(({ date: day, amount }) => `${formatDate(day)}: ${formatMoney(Math.round(amount * 100))}`)
    .join("\n");

const getScheduleChanges = (before, after) =>
  getChanges([["Графік платежів", describeSchedule]], before, after);

router.get("/", (req, res) => {
  const { rows, sums, ...page } = readPage(getListOptions(req.query));
  res.json({ items: rows.map(toContract), ...page });
});

router.get("/export", (req, res) => {
  sendCsv(res, "contracts", CSV_COLUMNS, readAll(getListOptions(req.query)).map(toContract));
});

// Найбільші значення для фільтрів-проміжків
router.get("/limits", (req, res) => {
  const { amount, balance } = db
    .prepare(`SELECT MAX(k.amount) AS amount, MAX(${BALANCE}) AS balance FROM contracts k`)
    .get();
  res.json({ amount: amount / 100, balance: balance / 100 });
});

router.get("/:id", (req, res) => {
  const row = findRow(req.params.id);
  res.json({ ...toContract(row), schedule: getSchedule(row.id, row.paid) });
});

router.put("/:id/schedule", (req, res) => {
  const row = findRow(req.params.id);
  const schedule = transaction(() => {
    const before = getSchedule(row.id, row.paid);
    saveSchedule(row, req.body?.items);
    const after = getSchedule(row.id, row.paid);
    addRecord(req.user, {
      action: "update",
      entity: "contract",
      title: row.number,
      pageId: row.id,
      changes: getScheduleChanges(before, after),
    });
    return after;
  });
  res.json(schedule);
});

router.post("/", (req, res) => {
  const values = readContract(req.body);
  const contract = transaction(() => {
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO contracts (number, client_id, subject, amount, start_date, end_date, status, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(...values);
    const created = toContract(findRow(lastInsertRowid));
    addRecord(req.user, {
      action: "create",
      entity: "contract",
      title: created.number,
      pageId: created.id,
    });
    return created;
  });
  res.status(201).json(contract);
});

router.put("/:id", (req, res) => {
  const current = findRow(req.params.id);
  const values = readContract(req.body, current);
  const updated = transaction(() => {
    db.prepare(
      `UPDATE contracts
       SET number = ?, client_id = ?, subject = ?, amount = ?, start_date = ?, end_date = ?, status = ?, note = ?
       WHERE id = ?`
    ).run(...values, current.id);
    const row = findRow(current.id);
    rescaleSchedule(current.id, current.amount, row.amount);
    const result = toContract(row);
    addRecord(req.user, {
      action: "update",
      entity: "contract",
      title: result.number,
      pageId: result.id,
      changes: getChanges(CSV_COLUMNS, toContract(current), result),
    });
    return toContract(findRow(current.id));
  });
  res.json(updated);
});

router.delete("/:id", (req, res) => {
  const contract = toContract(findRow(req.params.id));
  if (contract.paid > 0) {
    throw new ApiError(409, "Не можна видалити договір, за яким є платежі");
  }
  transaction(() => {
    db.prepare("DELETE FROM contracts WHERE id = ?").run(contract.id);
    addRecord(req.user, {
      action: "delete",
      entity: "contract",
      title: contract.number,
      changes: getChanges(CSV_COLUMNS, contract, null),
    });
  });
  res.status(204).end();
});

module.exports = router;
