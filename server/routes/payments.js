const express = require("express");
const db = require("../db");
const { ApiError, text, oneOf, date, money, formatMoney } = require("../validate");

const router = express.Router();

const SELECT_PAYMENTS = `
  SELECT p.*, k.number AS contract_number, k.client_id, c.name AS client_name
  FROM payments p
  JOIN contracts k ON k.id = p.contract_id
  JOIN clients c ON c.id = k.client_id
`;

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
  const method = oneOf(body.method, ["bank", "card", "cash"], "Спосіб оплати");

  // Під час редагування сам платіж не враховується у сплаченій сумі
  const { paid } = db
    .prepare("SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE contract_id = ? AND id <> ?")
    .get(contract.id, paymentId);
  const balance = contract.amount - paid;
  if (amount > balance) {
    throw new ApiError(409, `Сума перевищує залишок за договором: ${formatMoney(balance)}`);
  }

  return [contract.id, amount, paymentDate, method, text(body.note)];
};

router.get("/", (req, res) => {
  const { contractId } = req.query;
  const order = "ORDER BY p.date DESC, p.id DESC";
  const rows = contractId
    ? db.prepare(`${SELECT_PAYMENTS} WHERE p.contract_id = ? ${order}`).all(contractId)
    : db.prepare(`${SELECT_PAYMENTS} ${order}`).all();
  res.json(rows.map(toPayment));
});

router.post("/", (req, res) => {
  const values = readPayment(req.body);
  const result = db
    .prepare("INSERT INTO payments (contract_id, amount, date, method, note) VALUES (?, ?, ?, ?, ?)")
    .run(...values);
  res.status(201).json(findPayment(result.lastInsertRowid));
});

router.put("/:id", (req, res) => {
  const { id } = findPayment(req.params.id);
  db.prepare(
    "UPDATE payments SET contract_id = ?, amount = ?, date = ?, method = ?, note = ? WHERE id = ?"
  ).run(...readPayment(req.body, id), id);
  res.json(findPayment(id));
});

router.delete("/:id", (req, res) => {
  const { id } = findPayment(req.params.id);
  db.prepare("DELETE FROM payments WHERE id = ?").run(id);
  res.status(204).end();
});

module.exports = router;
