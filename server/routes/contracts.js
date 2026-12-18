const express = require("express");
const db = require("../db");
const { readPage } = require("../list");
const { ApiError, text, required, oneOf, date, money, formatMoney } = require("../validate");

const router = express.Router();

const STATUSES = ["draft", "active", "completed", "cancelled"];

// LEFT JOIN: SQLite пропускає таблиці, які не потрібні для запиту
const TABLES = "contracts k LEFT JOIN clients c ON c.id = k.client_id";
const PAID = "(SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.contract_id = k.id)";
const IS_PAYABLE = "k.status IN ('active', 'completed')";

const SELECT_CONTRACTS = `SELECT k.*, c.name AS client_name, ${PAID} AS paid FROM ${TABLES}`;

const SORTS = {
  number: "sort_key(k.number)",
  clientName: "sort_key(c.name)",
  subject: "sort_key(k.subject)",
  endDate: "k.end_date",
  amount: "k.amount",
  balance: `CASE WHEN ${IS_PAYABLE} THEN k.amount - ${PAID} ELSE 0 END`,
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
    .prepare("SELECT MAX(CAST(SUBSTR(number, ?) AS INTEGER)) AS last FROM contracts WHERE number LIKE ?")
    .get(prefix.length + 1, `${prefix}%`);
  return prefix + String((last || 0) + 1).padStart(3, "0");
};

const readContract = (body = {}, current = null) => {
  const client = db.prepare("SELECT id FROM clients WHERE id = ?").get(Number(body.clientId));
  if (!client) throw new ApiError(400, "Оберіть клієнта");

  const subject = required(body.subject, "Предмет договору");
  const amount = money(body.amount, "Сума");
  const startDate = date(body.startDate, "Дата початку");
  const endDate = date(body.endDate, "Дата завершення");
  const status = oneOf(body.status, STATUSES, "Статус");

  if (endDate < startDate) {
    throw new ApiError(400, "Дата завершення не може бути раніше дати початку");
  }
  if (current && amount < current.paid) {
    throw new ApiError(409, `Сума не може бути меншою за вже сплачену: ${formatMoney(current.paid)}`);
  }
  if (current && current.paid > 0 && status === "draft") {
    throw new ApiError(409, "Договір із платежами не можна повернути у чернетки");
  }

  const number = text(body.number) || current?.number || nextNumber(startDate.slice(0, 4));
  const same = db.prepare("SELECT id FROM contracts WHERE number = ?").get(number);
  if (same && same.id !== current?.id) {
    throw new ApiError(409, `Договір з номером ${number} вже існує`);
  }

  return [number, client.id, subject, amount, startDate, endDate, status, text(body.note)];
};

router.get("/", (req, res) => {
  const search = text(req.query.search).toLowerCase();
  const { clientId, status, payable } = req.query;

  const conditions = [];
  if (clientId) conditions.push(["k.client_id = ?", Number(clientId)]);
  if (STATUSES.includes(status)) conditions.push(["k.status = ?", status]);
  if (search) {
    conditions.push(["has_text(k.number || ' ' || c.name || ' ' || k.subject, ?)", search]);
  }
  // Договори, за якими ще можна внести платіж
  if (payable) conditions.push([`${IS_PAYABLE} AND k.amount - ${PAID} > ?`, 0]);

  const { rows, total, page, pages, pageSize } = readPage({
    from: TABLES,
    id: "k.id",
    select: SELECT_CONTRACTS,
    conditions,
    sorts: SORTS,
    defaultOrder: "k.id DESC",
    query: req.query,
  });
  res.json({ items: rows.map(toContract), total, page, pages, pageSize });
});

router.get("/:id", (req, res) => {
  res.json(toContract(findRow(req.params.id)));
});

router.post("/", (req, res) => {
  const values = readContract(req.body);
  const result = db
    .prepare(
      `INSERT INTO contracts (number, client_id, subject, amount, start_date, end_date, status, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(...values);
  res.status(201).json(toContract(findRow(result.lastInsertRowid)));
});

router.put("/:id", (req, res) => {
  const current = findRow(req.params.id);
  db.prepare(
    `UPDATE contracts
     SET number = ?, client_id = ?, subject = ?, amount = ?, start_date = ?, end_date = ?, status = ?, note = ?
     WHERE id = ?`
  ).run(...readContract(req.body, current), current.id);
  res.json(toContract(findRow(current.id)));
});

router.delete("/:id", (req, res) => {
  const contract = findRow(req.params.id);
  if (contract.paid > 0) {
    throw new ApiError(409, "Не можна видалити договір, за яким є платежі");
  }
  db.prepare("DELETE FROM contracts WHERE id = ?").run(contract.id);
  res.status(204).end();
});

module.exports = router;
