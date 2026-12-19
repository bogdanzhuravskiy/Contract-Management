const express = require("express");
const db = require("../db");
const getAct = require("../act");
const { sendCsv } = require("../csv");
const { addRecord, getChanges } = require("../history");
const { getRange, readPage, readAll } = require("../list");
const transaction = require("../transaction");
const { NOTE_LENGTH, ApiError, text, optional, required, oneOf, date } = require("../validate");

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

const readClient = (body = {}, clientId = 0) => {
  const type = oneOf(body.type, ["company", "person"], "Тип клієнта");
  const name = required(body.name, type === "company" ? "Назва" : "ПІБ");
  const phone = required(body.phone, "Телефон");
  const code = text(body.code);
  const email = optional(body.email, "Email");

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

  const same = code && db.prepare("SELECT name FROM clients WHERE code = ? AND id <> ?").get(code, clientId);
  if (same) throw new ApiError(409, `Клієнт із кодом ${code} вже є: ${same.name}`);

  const contact = type === "company" ? optional(body.contact, "Контактна особа") : "";
  const address = optional(body.address, "Адреса");
  const note = optional(body.note, "Примітка", NOTE_LENGTH);
  return [type, name, code, contact, phone, email, address, note];
};

// Третє значення позначає поля, які рахуються автоматично
const CSV_COLUMNS = [
  ["Назва або ПІБ", (client) => client.name],
  ["Тип", (client) => (client.type === "company" ? "Юридична особа" : "Фізична особа")],
  ["Код", (client) => client.code],
  ["Контактна особа", (client) => client.contact],
  ["Телефон", (client) => client.phone],
  ["Email", (client) => client.email],
  ["Адреса", (client) => client.address],
  ["Договорів", (client) => client.contractsCount, true],
  ["До сплати", (client) => client.debt, true],
  ["Примітка", (client) => client.note],
];

const getListOptions = (query) => {
  const search = text(query.search).toLowerCase();
  const { type } = query;

  const conditions = [
    ...getRange(query.contractsCount, CONTRACTS_COUNT),
    ...getRange(query.debt, DEBT, 100),
  ];
  if (["company", "person"].includes(type)) conditions.push(["c.type = ?", type]);
  if (search) conditions.push([SEARCH, search]);

  return {
    from: "clients c",
    id: "c.id",
    select: SELECT_CLIENTS,
    conditions,
    sorts: SORTS,
    defaultOrder: "c.id DESC",
    query,
  };
};

router.get("/", (req, res) => {
  const { rows, sums, ...page } = readPage(getListOptions(req.query));
  res.json({ items: rows.map(toClient), ...page });
});

router.get("/export", (req, res) => {
  sendCsv(res, "clients", CSV_COLUMNS, readAll(getListOptions(req.query)).map(toClient));
});

// Найбільші значення для фільтрів-проміжків
router.get("/limits", (req, res) => {
  const { contractsCount, debt } = db
    .prepare(`SELECT MAX(${CONTRACTS_COUNT}) AS contractsCount, MAX(${DEBT}) AS debt FROM clients c`)
    .get();
  res.json({ contractsCount, debt: debt / 100 });
});

router.get("/:id", (req, res) => {
  res.json(findClient(req.params.id));
});

router.get("/:id/act", (req, res) => {
  const { id } = findClient(req.params.id);
  const from = date(req.query.from, "Початок періоду");
  const to = date(req.query.to, "Кінець періоду");
  if (from > to) throw new ApiError(400, "Початок періоду не може бути пізніше кінця");
  res.json(getAct(id, from, to));
});

router.post("/", (req, res) => {
  const values = readClient(req.body);
  const client = transaction(() => {
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO clients (type, name, code, contact, phone, email, address, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(...values);
    const created = findClient(lastInsertRowid);
    addRecord(req.user, {
      action: "create",
      entity: "client",
      title: created.name,
      pageId: created.id,
    });
    return created;
  });
  res.status(201).json(client);
});

router.put("/:id", (req, res) => {
  const client = findClient(req.params.id);
  const values = readClient(req.body, client.id);
  const updated = transaction(() => {
    db.prepare(
      `UPDATE clients
       SET type = ?, name = ?, code = ?, contact = ?, phone = ?, email = ?, address = ?, note = ?
       WHERE id = ?`
    ).run(...values, client.id);
    const result = findClient(client.id);
    addRecord(req.user, {
      action: "update",
      entity: "client",
      title: result.name,
      pageId: result.id,
      changes: getChanges(CSV_COLUMNS, client, result),
    });
    return result;
  });
  res.json(updated);
});

router.delete("/:id", (req, res) => {
  const client = findClient(req.params.id);
  if (client.contractsCount > 0) {
    throw new ApiError(409, "Не можна видалити клієнта, який має договори");
  }
  transaction(() => {
    db.prepare("DELETE FROM clients WHERE id = ?").run(client.id);
    addRecord(req.user, {
      action: "delete",
      entity: "client",
      title: client.name,
      changes: getChanges(CSV_COLUMNS, client, null),
    });
  });
  res.status(204).end();
});

module.exports = router;
