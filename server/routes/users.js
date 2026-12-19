const express = require("express");
const db = require("../db");
const { hashPassword, endUserSessions } = require("../auth");
const { addRecord, getChanges, getUserTitle } = require("../history");
const { readPage } = require("../list");
const transaction = require("../transaction");
const { USER_ROLES, checkAccess, readUser, readRole, readPassword } = require("../users");
const { ApiError } = require("../validate");

const router = express.Router();

const SELECT_USERS = "SELECT u.id, u.name, u.login, u.role FROM users u";

const FIELDS = [
  ["Ім'я", (user) => user.name],
  ["Логін", (user) => user.login],
  ["Роль", (user) => USER_ROLES[user.role]],
];

const findById = (id) => {
  const user = db.prepare(`${SELECT_USERS} WHERE u.id = ?`).get(id);
  if (!user) throw new ApiError(404, "Користувача не знайдено");
  return user;
};

const checkLogin = (login, userId = 0) => {
  if (db.prepare("SELECT 1 FROM users WHERE login = ? AND id <> ?").get(login, userId)) {
    throw new ApiError(409, `Логін ${login} вже зайнято`);
  }
};

router.get("/", (req, res) => {
  const { rows, sums, ...page } = readPage({
    from: "users u",
    id: "u.id",
    select: SELECT_USERS,
    conditions: [],
    sorts: { name: "sort_key(u.name)", login: "u.login", role: "instr('owner admin manager', u.role)" },
    defaultOrder: "u.id",
    query: req.query,
  });
  res.json({ items: rows, ...page });
});

router.post("/", async (req, res) => {
  const { name, login } = readUser(req.body);
  const role = readRole(req.body.role);
  checkAccess(req.user, role);
  const passwordHash = await hashPassword(readPassword(req.body.password));

  checkLogin(login);
  const user = transaction(() => {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO users (name, login, role, password_hash) VALUES (?, ?, ?, ?)")
      .run(name, login, role, passwordHash);
    const created = findById(lastInsertRowid);
    addRecord(req.user, { action: "create", entity: "user", title: getUserTitle(created) });
    return created;
  });
  res.status(201).json(user);
});

router.put("/:id", async (req, res) => {
  const { name, login } = readUser(req.body);
  const { role, password } = req.body;
  const passwordHash = password ? await hashPassword(readPassword(password)) : null;

  const user = findById(req.params.id);
  if (user.id !== req.user.id) {
    checkAccess(req.user, user.role);
    checkAccess(req.user, readRole(role));
  } else if (role !== user.role) {
    throw new ApiError(409, "Не можна змінити власну роль");
  } else if (password) {
    throw new ApiError(409, "Щоб змінити власний пароль, натисніть на своє ім'я вгорі сторінки");
  }
  checkLogin(login, user.id);

  const updated = transaction(() => {
    db.prepare(
      `UPDATE users SET name = ?, login = ?, role = ?, password_hash = COALESCE(?, password_hash)
       WHERE id = ?`
    ).run(name, login, role, passwordHash, user.id);
    if (passwordHash) endUserSessions(user.id);

    const result = findById(user.id);
    const changes = getChanges(FIELDS, user, result);
    if (passwordHash) changes.push(["Пароль", "", "змінено"]);
    addRecord(req.user, { action: "update", entity: "user", title: getUserTitle(result), changes });
    return result;
  });
  res.json(updated);
});

router.delete("/:id", (req, res) => {
  const user = findById(req.params.id);
  if (user.id === req.user.id) throw new ApiError(409, "Не можна видалити власний обліковий запис");
  checkAccess(req.user, user.role);
  transaction(() => {
    db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
    addRecord(req.user, {
      action: "delete",
      entity: "user",
      title: getUserTitle(user),
      changes: getChanges(FIELDS, user, null),
    });
  });
  res.status(204).end();
});

module.exports = router;
