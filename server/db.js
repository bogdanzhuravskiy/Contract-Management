const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const dbFile = process.env.DB_FILE || path.join(__dirname, "data.db");
const db = new DatabaseSync(dbFile);

db.exec("PRAGMA foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS clients (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    type       TEXT NOT NULL CHECK (type IN ('company', 'person')),
    name       TEXT NOT NULL,
    code       TEXT NOT NULL DEFAULT '',
    contact    TEXT NOT NULL DEFAULT '',
    phone      TEXT NOT NULL,
    email      TEXT NOT NULL DEFAULT '',
    address    TEXT NOT NULL DEFAULT '',
    note       TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS contracts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    number     TEXT NOT NULL UNIQUE,
    client_id  INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
    subject    TEXT NOT NULL,
    amount     INTEGER NOT NULL CHECK (amount > 0),
    start_date TEXT NOT NULL,
    end_date   TEXT NOT NULL,
    status     TEXT NOT NULL CHECK (status IN ('draft', 'active', 'completed', 'cancelled')),
    note       TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS payments (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    contract_id INTEGER NOT NULL REFERENCES contracts(id) ON DELETE RESTRICT,
    amount      INTEGER NOT NULL CHECK (amount > 0),
    date        TEXT NOT NULL,
    method      TEXT NOT NULL CHECK (method IN ('bank', 'card', 'cash')),
    note        TEXT NOT NULL DEFAULT ''
  );

  CREATE INDEX IF NOT EXISTS idx_contracts_client ON contracts(client_id);
  CREATE INDEX IF NOT EXISTS idx_payments_contract_amount ON payments(contract_id, amount);
  CREATE INDEX IF NOT EXISTS idx_payments_date ON payments(date);
`);

module.exports = db;
