const db = require("./db");
const { TODAY } = require("./debt");
const { ApiError, date, money, formatMoney } = require("./validate");

const MAX_ITEMS = 120;

const readRows = (contractId) =>
  db
    .prepare(
      `SELECT id, date, amount, date < ${TODAY} AS is_past
       FROM installments WHERE contract_id = ? ORDER BY date, id`
    )
    .all(contractId);

// Платежі погашають графік по черзі, починаючи з найранішої дати
const getSchedule = (contractId, paid) => {
  let rest = paid;
  return readRows(contractId).map((row) => {
    const covered = Math.min(row.amount, rest);
    rest -= covered;
    let status = row.is_past ? "overdue" : "planned";
    if (covered === row.amount) status = "paid";
    return { id: row.id, date: row.date, amount: row.amount / 100, paid: covered / 100, status };
  });
};

const saveSchedule = (contract, items) => {
  if (!Array.isArray(items) || items.length > MAX_ITEMS) {
    throw new ApiError(400, `Графік може містити не більше ${MAX_ITEMS} платежів`);
  }
  const rows = items.map((item) => ({
    date: date(item?.date, "Дата"),
    amount: money(item?.amount, "Сума"),
  }));
  if (rows.some((row) => row.date < contract.start_date)) {
    throw new ApiError(400, "Дата платежу не може бути раніше початку договору");
  }
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  if (rows.length > 0 && total !== contract.amount) {
    throw new ApiError(
      400,
      `Сума графіка ${formatMoney(total)} не збігається із сумою договору ${formatMoney(contract.amount)}`
    );
  }

  db.prepare("DELETE FROM installments WHERE contract_id = ?").run(contract.id);
  const insert = db.prepare("INSERT INTO installments (contract_id, date, amount) VALUES (?, ?, ?)");
  rows.forEach((row) => insert.run(contract.id, row.date, row.amount));
};

// Після зміни суми договору графік перераховується пропорційно
const rescaleSchedule = (contractId, oldAmount, newAmount) => {
  const rows = readRows(contractId);
  if (rows.length === 0 || oldAmount === newAmount) return;

  const amounts = rows.map(({ amount }) => Math.floor((amount * newAmount) / oldAmount));
  amounts[amounts.length - 1] += newAmount - amounts.reduce((sum, amount) => sum + amount, 0);
  if (amounts.some((amount) => amount <= 0)) {
    throw new ApiError(409, "Сума замала для поточного графіка. Спочатку змініть графік");
  }
  const update = db.prepare("UPDATE installments SET amount = ? WHERE id = ?");
  rows.forEach(({ id }, index) => update.run(amounts[index], id));
};

module.exports = { getSchedule, saveSchedule, rescaleSchedule };
