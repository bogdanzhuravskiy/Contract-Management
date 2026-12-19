const TODAY = "date('now', 'localtime')";

const IS_PAYABLE = "k.status IN ('active', 'completed')";

const PAID = "(SELECT COALESCE(SUM(p.amount), 0) FROM payments p WHERE p.contract_id = k.id)";

// Скільки мало бути сплачено до сьогодні: за графіком, а без нього - до кінця договору
const EXPECTED = `
  CASE
    WHEN EXISTS (SELECT 1 FROM installments i WHERE i.contract_id = k.id) THEN (
      SELECT COALESCE(SUM(i.amount), 0) FROM installments i
      WHERE i.contract_id = k.id AND i.date < ${TODAY}
    )
    WHEN k.end_date < ${TODAY} THEN k.amount
    ELSE 0
  END
`;

const OVERDUE = `CASE WHEN ${IS_PAYABLE} THEN MAX(0, ${EXPECTED} - ${PAID}) ELSE 0 END`;

// Чинні договори, що завершуються найближчими 30 днями
const IS_ENDING = `k.status = 'active' AND k.end_date BETWEEN ${TODAY} AND date(${TODAY}, '+30 days')`;

module.exports = { TODAY, IS_PAYABLE, IS_ENDING, PAID, OVERDUE };
