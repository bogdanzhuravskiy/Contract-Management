const db = require("./db");

const PAGE_SIZE = 20;

const ALPHABET = "абвгґдеєжзиіїйклмнопрстуфхцчшщьюя";
const letterOrder = new Map(
  [...ALPHABET].map((letter, index) => [letter, String.fromCharCode(0x1000 + index)])
);

// SQLite не враховує регістр кирилиці та порядок українських літер
db.function("has_text", { deterministic: true }, (value, search) =>
  value.toLowerCase().includes(search) ? 1 : 0
);
db.function("sort_key", { deterministic: true }, (value) =>
  value
    .toLowerCase()
    .replace(/[а-яґєії]/g, (letter) => letterOrder.get(letter) || letter)
    .replace(/\d+/g, (digits) => digits.padStart(10, "0"))
);

// Повертає одну сторінку записів
const readPage = ({ from, id, select, conditions, sorts, defaultOrder, totals = "", query }) => {
  const where = conditions.length
    ? `WHERE ${conditions.map(([sql]) => sql).join(" AND ")}`
    : "";
  const values = conditions.map(([, value]) => value);

  const { total, ...sums } = db
    .prepare(`SELECT COUNT(*) AS total ${totals && `, ${totals}`} FROM ${from} ${where}`)
    .get(...values);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(query.page)) || 1));

  const direction = query.order === "desc" ? "DESC" : "ASC";
  const order = Object.hasOwn(sorts, query.sort || "")
    ? `${sorts[query.sort]} ${direction}, ${id} DESC`
    : defaultOrder;

  // Усі поля рахуються лише для записів сторінки
  const rows = db
    .prepare(
      `${select}
       WHERE ${id} IN (SELECT ${id} FROM ${from} ${where} ORDER BY ${order} LIMIT ? OFFSET ?)
       ORDER BY ${order}`
    )
    .all(...values, PAGE_SIZE, (page - 1) * PAGE_SIZE);

  return { rows, total, page, pages, pageSize: PAGE_SIZE, sums };
};

module.exports = { readPage };
