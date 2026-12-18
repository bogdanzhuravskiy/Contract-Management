const express = require("express");
const db = require("../db");
const { ApiError, text, required, oneOf, date, money, formatMoney } = require("../validate");

const router = express.Router();

const STATUSES = ["draft", "active", "completed", "cancelled"];

const SELECT_CONTRACTS = `
  SELECT k.*, c.name AS client_name,
    (SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.contract_id = k.id) AS paid
  FROM contracts k
  JOIN clients c ON c.id = k.client_id
`;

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
  const numbers = db
    .prepare("SELECT number FROM contracts WHERE number LIKE ?")
    .all(`${prefix}%`)
    .map((row) => Number(row.number.slice(prefix.length)))
    .filter(Number.isInteger);
  return prefix + String(Math.max(0, ...numbers) + 1).padStart(3, "0");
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
  const { clientId } = req.query;
  const rows = clientId
    ? db.prepare(`${SELECT_CONTRACTS} WHERE k.client_id = ? ORDER BY k.id DESC`).all(clientId)
    : db.prepare(`${SELECT_CONTRACTS} ORDER BY k.id DESC`).all();
  res.json(rows.map(toContract));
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
