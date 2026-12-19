const { ApiError } = require("./validate");

const BLOCK_TIME = 5 * 60 * 1000;
const LOGIN_LIMIT = 5;
const IP_LIMIT = 20;
const attempts = new Map();

const getKeys = (ip, login) => [`${ip} ${login}`, ip];

const clearOld = () => {
  attempts.forEach(({ time }, key) => {
    if (Date.now() - time >= BLOCK_TIME) attempts.delete(key);
  });
};

// Помилки рахуються окремо для логіна з однієї адреси та для всієї адреси
const startAttempt = (ip, login) => {
  clearOld();
  const keys = getKeys(ip, login);
  const [byLogin, byIp] = keys.map((key) => attempts.get(key)?.count || 0);
  if (byLogin >= LOGIN_LIMIT || byIp >= IP_LIMIT) {
    throw new ApiError(429, "Забагато спроб входу. Спробуйте через 5 хвилин");
  }
  attempts.set(keys[0], { count: byLogin + 1, time: Date.now() });
  attempts.set(keys[1], { count: byIp + 1, time: Date.now() });
};

// Вдала спроба не враховується, інші помилки з цієї адреси залишаються
const endAttempt = (ip, login) => {
  const [loginKey, ipKey] = getKeys(ip, login);
  attempts.delete(loginKey);
  const byIp = attempts.get(ipKey);
  if (byIp) byIp.count -= 1;
};

module.exports = { startAttempt, endAttempt };
