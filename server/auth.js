const crypto = require("crypto");
const { promisify } = require("util");
const db = require("./db");
const { ApiError } = require("./validate");

const scrypt = promisify(crypto.scrypt);

const COOKIE = "session";
const SESSION_TIME = 12 * 60 * 60 * 1000;

const hashPassword = async (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, 64);
  return `${salt}:${key.toString("hex")}`;
};

const verifyPassword = async (password, passwordHash) => {
  const [salt, key] = passwordHash.split(":");
  const actual = await scrypt(password, salt, 64);
  return crypto.timingSafeEqual(actual, Buffer.from(key, "hex"));
};

const FAKE_HASH = `${crypto.randomBytes(16).toString("hex")}:${crypto.randomBytes(64).toString("hex")}`;

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const readToken = (req) => {
  const match = /(?:^|;\s*)session=([\w-]+)/.exec(req.headers.cookie || "");
  return match ? hashToken(match[1]) : "";
};

// Користувач має один активний сеанс: новий вхід завершує попередній
const startSession = (res, userId) => {
  const token = crypto.randomBytes(32).toString("base64url");
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db.prepare("UPDATE sessions SET is_replaced = 1 WHERE user_id = ?").run(userId);
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(
    hashToken(token),
    userId,
    Date.now() + SESSION_TIME
  );
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: "strict", maxAge: SESSION_TIME });
};

const endSession = (req, res) => {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(readToken(req));
  res.clearCookie(COOKIE, { httpOnly: true, sameSite: "strict" });
};

const endUserSessions = (userId) => {
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
};

// Сеанс завершено, бо користувач увійшов на іншому пристрої
const isReplaced = (req) =>
  db
    .prepare("SELECT 1 FROM sessions WHERE token_hash = ? AND is_replaced = 1 AND expires_at > ?")
    .get(readToken(req), Date.now()) !== undefined;

const findUser = (req) =>
  db
    .prepare(
      `SELECT u.id, u.name, u.login, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND s.is_replaced = 0`
    )
    .get(readToken(req), Date.now());

const requireUser = (req, res, next) => {
  req.user = findUser(req);
  if (!req.user) throw new ApiError(401, "Увійдіть у систему");
  next();
};

const requireAdmin = (req, res, next) => {
  if (!["owner", "admin"].includes(req.user.role)) throw new ApiError(403, "Ця дія доступна лише адміністратору");
  next();
};

module.exports = {
  FAKE_HASH,
  hashPassword,
  verifyPassword,
  startSession,
  endSession,
  endUserSessions,
  isReplaced,
  findUser,
  requireUser,
  requireAdmin,
};
