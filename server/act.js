const db = require("./db");
const { IS_PAYABLE } = require("./debt");

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

// Акт звірки: сума договору нараховується у день його початку
const getAct = (clientId, from, to) => {
  const rows = db
    .prepare(
      `SELECT * FROM (
         SELECT 'contract' AS type, k.id, k.start_date AS date, k.number, k.subject,
           k.amount AS charged, 0 AS paid
         FROM contracts k WHERE k.client_id = :clientId AND ${IS_PAYABLE}
         UNION ALL
         SELECT 'payment', p.id, p.date, k.number, k.subject, 0, p.amount
         FROM payments p JOIN contracts k ON k.id = p.contract_id
         WHERE k.client_id = :clientId AND ${IS_PAYABLE}
       )
       WHERE date <= :to ORDER BY date, type, id`
    )
    .all({ clientId, to });

  const previous = rows.filter((row) => row.date < from);
  const current = rows.filter((row) => row.date >= from);
  const opening = sum(previous, "charged") - sum(previous, "paid");
  const charged = sum(current, "charged");
  const paid = sum(current, "paid");

  return {
    from,
    to,
    opening: opening / 100,
    charged: charged / 100,
    paid: paid / 100,
    closing: (opening + charged - paid) / 100,
    items: current.map((row) => ({ ...row, charged: row.charged / 100, paid: row.paid / 100 })),
  };
};

module.exports = getAct;
