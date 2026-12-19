const db = require("./db");
const { formatMoney } = require("./validate");

const toText = (value) =>
  typeof value === "number" ? formatMoney(Math.round(value * 100)) : value;

// columns: [назва поля, функція значення, чи рахується поле автоматично]
const getChanges = (columns, before, after) =>
  columns
    .filter(([, , isComputed]) => !isComputed)
    .map(([title, getValue]) => [
      title,
      before ? toText(getValue(before)) : "",
      after ? toText(getValue(after)) : "",
    ])
    .filter(([, from, to]) => from !== to);

const getUserTitle = ({ name, login }) => `${name} (${login})`;

// Ім'я зберігається текстом, щоб запис не зник разом із користувачем
// pageId - клієнт або договір, який відкривається за посиланням із журналу
const addRecord = (user, { action, entity, title, pageId = null, changes = [] }) => {
  if (action === "update" && changes.length === 0) return;
  db.prepare(
    "INSERT INTO history (user_name, action, entity, title, changes, page_id) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(getUserTitle(user), action, entity, title, JSON.stringify(changes), pageId);
};

module.exports = { getChanges, getUserTitle, addRecord };
