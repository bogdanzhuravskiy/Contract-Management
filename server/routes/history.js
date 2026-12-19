const express = require("express");
const { readPage } = require("../list");
const { text } = require("../validate");

const router = express.Router();

// page_id повертається, лише якщо клієнт або договір ще існує
const SELECT_HISTORY = `
  SELECT h.id, h.created_at, h.user_name, h.action, h.entity, h.title, h.changes,
    CASE WHEN h.entity = 'client'
      THEN (SELECT c.id FROM clients c WHERE c.id = h.page_id)
      ELSE (SELECT k.id FROM contracts k WHERE k.id = h.page_id)
    END AS page_id
  FROM history h
`;

const ENTITIES = ["client", "contract", "payment", "user"];

router.get("/", (req, res) => {
  const search = text(req.query.search).toLowerCase();
  const from = text(req.query.from);
  const to = text(req.query.to);
  const { entity } = req.query;

  const conditions = [];
  if (ENTITIES.includes(entity)) conditions.push(["h.entity = ?", entity]);
  if (from) conditions.push(["h.created_at >= ?", from]);
  if (to) conditions.push(["h.created_at < date(?, '+1 day')", to]);
  if (search) conditions.push(["has_text(h.user_name || ' ' || h.title, ?)", search]);

  const { rows, sums, ...page } = readPage({
    from: "history h",
    id: "h.id",
    select: SELECT_HISTORY,
    conditions,
    sorts: { createdAt: "h.id", userName: "sort_key(h.user_name)", title: "sort_key(h.title)" },
    defaultOrder: "h.id DESC",
    query: req.query,
  });

  const items = rows.map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    userName: row.user_name,
    action: row.action,
    entity: row.entity,
    title: row.title,
    pageId: row.page_id,
    changes: JSON.parse(row.changes),
  }));
  res.json({ items, ...page });
});

module.exports = router;
