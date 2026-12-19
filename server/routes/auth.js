const express = require("express");
const db = require("../db");
const {
  hashPassword,
  verifyPassword,
  startSession,
  endSession,
  isReplaced,
  findUser,
  requireUser,
} = require("../auth");
const { addRecord, getUserTitle } = require("../history");
const transaction = require("../transaction");
const { readUser, readPassword } = require("../users");
const { ApiError, text } = require("../validate");

const router = express.Router();

const MAX_ATTEMPTS = 5;
const BLOCK_TIME = 5 * 60 * 1000;
const attempts = new Map();

const hasUsers = () => db.prepare("SELECT 1 FROM users LIMIT 1").get() !== undefined;

const checkAttempts = (login) => {
  const { count, time } = attempts.get(login) || { count: 0, time: 0 };
  if (count < MAX_ATTEMPTS) return;
  if (Date.now() - time < BLOCK_TIME) {
    throw new ApiError(429, "Забагато спроб входу. Спробуйте через 5 хвилин");
  }
  attempts.delete(login);
};

const addAttempt = (login) => {
  if (attempts.size > 1000) attempts.clear();
  const count = (attempts.get(login)?.count || 0) + 1;
  attempts.set(login, { count, time: Date.now() });
};

// isFirstRun: користувачів ще немає, потрібно створити власника
router.get("/", (req, res) => {
  res.json({
    user: findUser(req) || null,
    isFirstRun: !hasUsers(),
    isReplaced: isReplaced(req),
  });
});

router.post("/setup", async (req, res) => {
  const { name, login } = readUser(req.body);
  const passwordHash = await hashPassword(readPassword(req.body?.password));
  if (hasUsers()) throw new ApiError(409, "Власника вже створено");

  const { lastInsertRowid } = db
    .prepare("INSERT INTO users (name, login, role, password_hash) VALUES (?, ?, 'owner', ?)")
    .run(name, login, passwordHash);
  startSession(res, lastInsertRowid);
  res.status(204).end();
});

router.post("/login", async (req, res) => {
  const login = text(req.body?.login).toLowerCase().slice(0, 100);
  const password = typeof req.body?.password === "string" ? req.body.password.slice(0, 100) : "";
  checkAttempts(login);
  addAttempt(login);

  const user = db.prepare("SELECT id, password_hash FROM users WHERE login = ?").get(login);
  const isCorrect = user && (await verifyPassword(password, user.password_hash));
  if (!isCorrect) throw new ApiError(400, "Неправильний логін або пароль");

  attempts.delete(login);
  startSession(res, user.id);
  res.status(204).end();
});

router.post("/logout", (req, res) => {
  endSession(req, res);
  res.status(204).end();
});

router.put("/password", requireUser, async (req, res) => {
  const { id, login } = req.user;
  const { currentPassword, password } = req.body || {};
  const newPassword = readPassword(password);
  checkAttempts(login);
  addAttempt(login);

  const user = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(id);
  const isCorrect =
    typeof currentPassword === "string" &&
    (await verifyPassword(currentPassword.slice(0, 100), user.password_hash));
  if (!isCorrect) throw new ApiError(400, "Неправильний поточний пароль");

  attempts.delete(login);
  if (newPassword === currentPassword) {
    throw new ApiError(400, "Новий пароль не може збігатися з поточним");
  }
  const passwordHash = await hashPassword(newPassword);
  transaction(() => {
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(passwordHash, id);
    addRecord(req.user, {
      action: "update",
      entity: "user",
      title: getUserTitle(req.user),
      changes: [["Пароль", "", "змінено"]],
    });
  });
  res.status(204).end();
});

module.exports = router;
