const express = require("express");
const db = require("../db");
const { readPage } = require("../list");
const { ApiError, text, required, oneOf } = require("../validate");

const router = express.Router();

const CONTRACTS_COUNT = "(SELECT COUNT(*) FROM contracts k WHERE k.client_id = c.id)";

// Борг рахується лише за чинними та виконаними договорами
const DEBT = `
  (SELECT COALESCE(SUM(k.amount - (
      SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.contract_id = k.id
    )), 0)
    FROM contracts k
    WHERE k.client_id = c.id AND k.status IN ('active', 'completed'))
`;

const SELECT_CLIENTS = `
  SELECT c.*, ${CONTRACTS_COUNT} AS contracts_count, ${DEBT} AS debt
  FROM clients c
`;

const SEARCH = `has_text(
  c.name || ' ' || c.code || ' ' || c.contact || ' ' || c.phone || ' ' || c.email || ' ' || c.address, ?
)`;

const SORTS = {
  name: "sort_key(c.name)",
  type: "c.type",
  phone: "c.phone",
  email: "c.email",
  contractsCount: CONTRACTS_COUNT,
  debt: DEBT,
};

const toClient = (row) => ({
  id: row.id,
  type: row.type,
  name: row.name,
  code: row.code,
  contact: row.contact,
  phone: row.phone,
  email: row.email,
  address: row.address,
  note: row.note,
  contractsCount: row.contracts_count,
  debt: row.debt / 100,
});

const findClient = (id) => {
  const row = db.prepare(`${SELECT_CLIENTS} WHERE c.id = ?`).get(id);
  if (!row) throw new ApiError(404, "Клієнта не знайдено");
  return toClient(row);
};

const readClient = (body = {}) => {
  const type = oneOf(body.type, ["company", "person"], "Тип клієнта");
  const name = required(body.name, type === "company" ? "Назва" : "ПІБ");
  const phone = required(body.phone, "Телефон");
  const code = text(body.code);
  const email = text(body.email);

  if (!/^\+?[\d\s()-]{10,20}$/.test(phone)) {
    throw new ApiError(400, "Некоректний номер телефону");
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, "Некоректна адреса email");
  }
  if (code && type === "company" && !/^\d{8}$/.test(code)) {
    throw new ApiError(400, "Код ЄДРПОУ має містити 8 цифр");
  }
  if (code && type === "person" && !/^\d{10}$/.test(code)) {
    throw new ApiError(400, "РНОКПП має містити 10 цифр");
  }

  const contact = type === "company" ? text(body.contact) : "";
  return [type, name, code, contact, phone, email, text(body.address), text(body.note)];
};

router.get("/", (req, res) => {
  const search = text(req.query.search).toLowerCase();
  const { rows, total, page, pages, pageSize } = readPage({
    from: "clients c",
    id: "c.id",
    select: SELECT_CLIENTS,
    conditions: search ? [[SEARCH, search]] : [],
    sorts: SORTS,
    defaultOrder: "c.id DESC",
    query: req.query,
  });
  res.json({ items: rows.map(toClient), total, page, pages, pageSize });
});

router.get("/:id", (req, res) => {
  res.json(findClient(req.params.id));
});

router.post("/", (req, res) => {
  const values = readClient(req.body);
  const result = db
    .prepare(
      `INSERT INTO clients (type, name, code, contact, phone, email, address, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(...values);
  res.status(201).json(findClient(result.lastInsertRowid));
});

router.put("/:id", (req, res) => {
  const { id } = findClient(req.params.id);
  db.prepare(
    `UPDATE clients
     SET type = ?, name = ?, code = ?, contact = ?, phone = ?, email = ?, address = ?, note = ?
     WHERE id = ?`
  ).run(...readClient(req.body), id);
  res.json(findClient(id));
});

router.delete("/:id", (req, res) => {
  const client = findClient(req.params.id);
  if (client.contractsCount > 0) {
    throw new ApiError(409, "Не можна видалити клієнта, який має договори");
  }
  db.prepare("DELETE FROM clients WHERE id = ?").run(client.id);
  res.status(204).end();
});

module.exports = router;
