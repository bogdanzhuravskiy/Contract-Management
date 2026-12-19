const express = require("express");
const { startAttempt, endAttempt } = require("../attempts");
const db = require("../db");
const {
  FAKE_HASH,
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
const { isLogin, isPassword, readUser, readPassword } = require("../users");
const { ApiError, text } = require("../validate");

const router = express.Router();

const hasUsers = () => db.prepare("SELECT 1 FROM users LIMIT 1").get() !== undefined;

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

// Для невідомого логіна теж рахується хеш, щоб час відповіді його не видавав
const findByPassword = async (login, password) => {
  const user = db.prepare("SELECT id, password_hash FROM users WHERE login = ?").get(login);
  const isCorrect = await verifyPassword(password, user ? user.password_hash : FAKE_HASH);
  return isCorrect ? user : undefined;
};

router.post("/login", async (req, res) => {
  const login = text(req.body?.login).toLowerCase().slice(0, 100);
  const password = req.body?.password;
  startAttempt(req.ip, login);

  const user = isLogin(login) && isPassword(password) && (await findByPassword(login, password));
  if (!user) throw new ApiError(400, "Неправильний логін або пароль");

  endAttempt(req.ip, login);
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
  startAttempt(req.ip, login);

  const user = db.prepare("SELECT password_hash FROM users WHERE id = ?").get(id);
  const isCorrect =
    isPassword(currentPassword) && (await verifyPassword(currentPassword, user.password_hash));
  if (!isCorrect) throw new ApiError(400, "Неправильний поточний пароль");

  endAttempt(req.ip, login);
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
