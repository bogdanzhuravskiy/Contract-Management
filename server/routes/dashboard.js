const express = require("express");
const db = require("../db");
const { TODAY, IS_PAYABLE, IS_ENDING, PAID, OVERDUE } = require("../debt");

const router = express.Router();

const MONTHS = 12;
const ROWS_LIMIT = 5;

const getTotals = () => {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS contracts, SUM(status = 'active') AS active,
         COALESCE(SUM(balance), 0) AS debt, COALESCE(SUM(overdue), 0) AS overdue,
         COALESCE(SUM(overdue > 0), 0) AS overdue_count
       FROM (
         SELECT k.status, k.amount - ${PAID} AS balance, ${OVERDUE} AS overdue
         FROM contracts k WHERE ${IS_PAYABLE}
       )`
    )
    .get();
  return {
    active: row.active || 0,
    debt: row.debt / 100,
    overdue: row.overdue / 100,
    overdueCount: row.overdue_count,
  };
};

// Надходження за останні 12 місяців, включно з місяцями без платежів
const getMonths = () =>
  db
    .prepare(
      `WITH RECURSIVE months(start, number) AS (
         SELECT date(${TODAY}, 'start of month', '-${MONTHS - 1} months'), 1
         UNION ALL
         SELECT date(start, '+1 month'), number + 1 FROM months WHERE number < ${MONTHS}
       )
       SELECT substr(m.start, 1, 7) AS month, (
         SELECT COALESCE(SUM(p.amount), 0) FROM payments p
         WHERE p.date >= m.start AND p.date < date(m.start, '+1 month')
       ) AS amount
       FROM months m ORDER BY m.start`
    )
    .all()
    .map(({ month, amount }) => ({ month, amount: amount / 100 }));

const getOverdue = () =>
  db
    .prepare(
      `SELECT * FROM (
         SELECT k.id, k.number, c.name AS clientName, ${OVERDUE} AS overdue
         FROM contracts k JOIN clients c ON c.id = k.client_id
       )
       WHERE overdue > 0 ORDER BY overdue DESC LIMIT ${ROWS_LIMIT}`
    )
    .all()
    .map((row) => ({ ...row, overdue: row.overdue / 100 }));

// Найближчі 30 днів; договір без графіка оплачується до дати завершення
const getUpcoming = () =>
  db
    .prepare(
      `WITH dues AS (
         SELECT i.id, i.contract_id, i.date, i.amount,
           SUM(i.amount) OVER (PARTITION BY i.contract_id ORDER BY i.date, i.id) AS total
         FROM installments i
         UNION ALL
         SELECT 0, k.id, k.end_date, k.amount, k.amount FROM contracts k
         WHERE NOT EXISTS (SELECT 1 FROM installments i WHERE i.contract_id = k.id)
       )
       SELECT k.id, k.number, c.name AS clientName, d.date, MIN(d.amount, d.total - ${PAID}) AS amount
       FROM dues d
       JOIN contracts k ON k.id = d.contract_id
       JOIN clients c ON c.id = k.client_id
       WHERE d.date BETWEEN ${TODAY} AND date(${TODAY}, '+30 days')
         AND ${IS_PAYABLE} AND d.total > ${PAID}
       ORDER BY d.date, k.id, d.id LIMIT ${ROWS_LIMIT}`
    )
    .all()
    .map((row) => ({ ...row, amount: row.amount / 100 }));

const getEnding = () => ({
  endingCount: db.prepare(`SELECT COUNT(*) AS count FROM contracts k WHERE ${IS_ENDING}`).get().count,
  ending: db
    .prepare(
      `SELECT k.id, k.number, c.name AS clientName, k.end_date AS endDate
       FROM contracts k JOIN clients c ON c.id = k.client_id
       WHERE ${IS_ENDING} ORDER BY k.end_date, k.id LIMIT ${ROWS_LIMIT}`
    )
    .all(),
});

router.get("/", (req, res) => {
  const months = getMonths();
  res.json({
    ...getTotals(),
    received: months.at(-1).amount,
    months,
    overdueContracts: getOverdue(),
    upcoming: getUpcoming(),
    ...getEnding(),
  });
});

module.exports = router;
