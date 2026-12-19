const db = require("./db");
const { text } = require("./validate");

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

const getWhere = (conditions) => ({
  where: conditions.length ? `WHERE ${conditions.map(([sql]) => sql).join(" AND ")}` : "",
  values: conditions.flatMap(([, ...values]) => values),
});

// Умови для проміжку "100-500", "100-" або "-500"; scale переводить гривні у копійки
const getRange = (value, expression, scale = 1) => {
  const [, from, to] = /^([\d.]*)-([\d.]*)$/.exec(text(value)) || [];
  return [
    [from, ">="],
    [to, "<="],
  ]
    .filter(([limit]) => limit && Number.isFinite(Number(limit)))
    .map(([limit, operator]) => [`${expression} ${operator} ?`, Math.round(limit * scale)]);
};

const getOrder = ({ id, sorts, defaultOrder, query }) => {
  const direction = query.order === "desc" ? "DESC" : "ASC";
  return Object.hasOwn(sorts, query.sort || "")
    ? `${sorts[query.sort]} ${direction}, ${id} DESC`
    : defaultOrder;
};

// Повертає одну сторінку записів
const readPage = (options) => {
  const { from, id, select, conditions, totals = "", query } = options;
  const { where, values } = getWhere(conditions);
  const order = getOrder(options);

  const { total, ...sums } = db
    .prepare(`SELECT COUNT(*) AS total ${totals && `, ${totals}`} FROM ${from} ${where}`)
    .get(...values);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Math.trunc(Number(query.page)) || 1));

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

// Повертає всі знайдені записи для експорту
const readAll = (options) => {
  const { where, values } = getWhere(options.conditions);
  return db.prepare(`${options.select} ${where} ORDER BY ${getOrder(options)}`).all(...values);
};

module.exports = { getRange, readPage, readAll };
