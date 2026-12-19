const escapeValue = (value) => {
  if (typeof value === "number") return String(value).replace(".", ",");
  // Табуляція не дає Excel виконати текст як формулу
  const text = /^[=+\-@]/.test(value) ? `\t${value}` : value;
  return /[";\r\n\t]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

// columns: [заголовок, функція значення]
const sendCsv = (res, name, columns, rows) => {
  const lines = [
    columns.map(([title]) => title),
    ...rows.map((row) => columns.map(([, getValue]) => escapeValue(getValue(row)))),
  ];
  res.attachment(`${name}.csv`);
  res.type("text/csv");
  // BOM потрібен Excel для правильного читання кирилиці
  res.send(`\uFEFF${lines.map((line) => line.join(";")).join("\r\n")}`);
};

const formatDate = (value) => value.split("-").reverse().join(".");

module.exports = { sendCsv, formatDate };
