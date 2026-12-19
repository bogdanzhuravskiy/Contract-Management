const express = require("express");
const db = require("../db");
const { sendCsv, formatDate } = require("../csv");
const { addRecord, getChanges } = require("../history");
const { getRange, readPage, readAll } = require("../list");
const transaction = require("../transaction");
const { NOTE_LENGTH, ApiError, text, optional, oneOf, date, money, formatMoney } = require("../validate");

const router = express.Router();

const METHODS = { bank: "Банківський переказ", card: "Картка", cash: "Готівка" };

// LEFT JOIN: SQLite пропускає таблиці, які не потрібні для запиту
const TABLES = `
  payments p
  LEFT JOIN contracts k ON k.id = p.contract_id
  LEFT JOIN clients c ON c.id = k.client_id
`;

const SELECT_PAYMENTS = `
  SELECT p.*, k.number AS contract_number, k.client_id, c.name AS client_name FROM ${TABLES}
`;

const SORTS = {
  date: "p.date",
  contractNumber: "sort_key(k.number)",
  clientName: "sort_key(c.name)",
  method: "p.method",
  note: "sort_key(p.note)",
  amount: "p.amount",
};

const toPayment = (row) => ({
  id: row.id,
  contractId: row.contract_id,
  contractNumber: row.contract_number,
  clientId: row.client_id,
  clientName: row.client_name,
  amount: row.amount / 100,
  date: row.date,
  method: row.method,
  note: row.note,
});

const findPayment = (id) => {
  const row = db.prepare(`${SELECT_PAYMENTS} WHERE p.id = ?`).get(id);
  if (!row) throw new ApiError(404, "Платіж не знайдено");
  return toPayment(row);
};

const readPayment = (body = {}, paymentId = 0) => {
  const contract = db
    .prepare("SELECT id, amount, status FROM contracts WHERE id = ?")
    .get(Number(body.contractId));
  if (!contract) throw new ApiError(400, "Оберіть договір");
  if (!["active", "completed"].includes(contract.status)) {
    throw new ApiError(409, "Платежі приймаються лише за чинним або виконаним договором");
  }

  const amount = money(body.amount, "Сума");
  const paymentDate = date(body.date, "Дата");
  const method = oneOf(body.method, Object.keys(METHODS), "Спосіб оплати");

  // Під час редагування сам платіж не враховується у сплаченій сумі
  const { paid } = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE contract_id = ? AND id <> ?")
    .get(contract.id, paymentId);
  const balance = contract.amount - paid;
  if (amount > balance) {
    throw new ApiError(409, `Сума перевищує залишок за договором: ${formatMoney(balance)}`);
  }

  const note = optional(body.note, "Примітка", NOTE_LENGTH);
  return [contract.id, amount, paymentDate, method, note];
};

const CSV_COLUMNS = [
  ["Дата", (payment) => formatDate(payment.date)],
  ["Договір", (payment) => payment.contractNumber],
  ["Клієнт", (payment) => payment.clientName],
  ["Спосіб оплати", (payment) => METHODS[payment.method]],
  ["Сума", (payment) => payment.amount],
  ["Примітка", (payment) => payment.note],
];

const getTitle = ({ contractNumber, amount }) =>
  `${contractNumber}, ${formatMoney(Math.round(amount * 100))}`;

const getListOptions = (query) => {
  const search = text(query.search).toLowerCase();
  const { contractId, method } = query;
  const from = text(query.from);
  const to = text(query.to);

  const conditions = getRange(query.amount, "p.amount", 100);
  if (contractId) conditions.push(["p.contract_id = ?", Number(contractId)]);
  if (Object.hasOwn(METHODS, method || "")) conditions.push(["p.method = ?", method]);
  if (from) conditions.push(["p.date >= ?", from]);
  if (to) conditions.push(["p.date <= ?", to]);
  if (search) conditions.push(["has_text(k.number || ' ' || c.name || ' ' || p.note, ?)", search]);

  return {
    from: TABLES,
    id: "p.id",
    select: SELECT_PAYMENTS,
    conditions,
    sorts: SORTS,
    defaultOrder: "p.date DESC, p.id DESC",
    totals: "COALESCE(SUM(p.amount), 0) AS amount",
    query,
  };
};

router.get("/", (req, res) => {
  const { rows, sums, ...page } = readPage(getListOptions(req.query));
  res.json({ items: rows.map(toPayment), ...page, amount: sums.amount / 100 });
});

router.get("/export", (req, res) => {
  sendCsv(res, "payments", CSV_COLUMNS, readAll(getListOptions(req.query)).map(toPayment));
});

// Найбільше значення для фільтра-проміжку
router.get("/limits", (req, res) => {
  const { amount } = db.prepare("SELECT MAX(amount) AS amount FROM payments").get();
  res.json({ amount: amount / 100 });
});

router.post("/", (req, res) => {
  const values = readPayment(req.body);
  const payment = transaction(() => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO payments (contract_id, amount, date, method, note) VALUES (?, ?, ?, ?, ?)")
      .run(...values);
    const created = findPayment(lastInsertRowid);
    addRecord(req.user, {
      action: "create",
      entity: "payment",
      title: getTitle(created),
      pageId: created.contractId,
    });
    return created;
  });
  res.status(201).json(payment);
});

router.put("/:id", (req, res) => {
  const payment = findPayment(req.params.id);
  const values = readPayment(req.body, payment.id);
  const updated = transaction(() => {
    db.prepare(
      "UPDATE payments SET contract_id = ?, amount = ?, date = ?, method = ?, note = ? WHERE id = ?"
    ).run(...values, payment.id);
    const result = findPayment(payment.id);
    addRecord(req.user, {
      action: "update",
      entity: "payment",
      title: getTitle(result),
      pageId: result.contractId,
      changes: getChanges(CSV_COLUMNS, payment, result),
    });
    return result;
  });
  res.json(updated);
});

router.delete("/:id", (req, res) => {
  const payment = findPayment(req.params.id);
  transaction(() => {
    db.prepare("DELETE FROM payments WHERE id = ?").run(payment.id);
    addRecord(req.user, {
      action: "delete",
      entity: "payment",
      title: getTitle(payment),
      pageId: payment.contractId,
      changes: getChanges(CSV_COLUMNS, payment, null),
    });
  });
  res.status(204).end();
});

module.exports = router;
