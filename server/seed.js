// Заповнює порожню базу демонстраційними (вигаданими) даними
const db = require("./db");

const { count } = db.prepare("SELECT COUNT(*) AS count FROM clients").get();
if (count > 0) {
  console.log("База вже містить дані, демонстраційні записи не додано.");
  process.exit(0);
}

const clients = [
  ["company", "ТОВ «Промінь»", "40000001", "Коваленко Ірина", "+380 61 000 00 01", "office@promin.example", "м. Запоріжжя, просп. Соборний, 100", ""],
  ["company", "ПП «Степовий край»", "40000002", "Мороз Андрій", "+380 61 000 00 02", "info@stepkray.example", "м. Запоріжжя, вул. Перемоги, 15", "Документи надсилати поштою"],
  ["person", "Литвин Олена Сергіївна", "", "", "+380 50 000 00 03", "o.lytvyn@mail.example", "м. Дніпро, вул. Робоча, 8", ""],
  ["company", "ТОВ «Вікна Плюс»", "40000004", "Шевчук Дмитро", "+380 61 000 00 04", "sales@vikna.example", "м. Запоріжжя, вул. Українська, 42", ""],
  ["person", "Бондар Максим Ігорович", "", "", "+380 67 000 00 05", "", "м. Запоріжжя", "Телефонувати після 14:00"],
  ["company", "ТОВ «Медсервіс»", "40000006", "Ткач Наталія", "+380 61 000 00 06", "med@medservis.example", "м. Київ, вул. Садова, 3", ""],
];

const contracts = [
  ["Д-2026/001", 1, "Розробка корпоративного сайту", 4800000, "2026-03-02", "2026-06-30", "completed"],
  ["Д-2026/002", 2, "Технічна підтримка комп'ютерної мережі", 3600000, "2026-04-01", "2027-03-31", "active"],
  ["Д-2026/003", 3, "Налаштування інтернет-магазину", 1850000, "2026-05-12", "2026-07-12", "completed"],
  ["Д-2026/004", 4, "Розробка каталогу продукції", 2750000, "2026-08-03", "2026-12-25", "active"],
  ["Д-2026/005", 1, "Супровід корпоративного сайту", 1200000, "2026-09-01", "2027-08-31", "active"],
  ["Д-2026/006", 5, "Створення сайту-візитки", 950000, "2026-09-14", "2026-10-30", "cancelled"],
  ["Д-2026/007", 6, "Модуль онлайн-запису пацієнтів", 6420050, "2026-10-05", "2027-02-26", "active"],
  ["Д-2026/008", 2, "Навчання персоналу", 800000, "2027-01-11", "2027-01-29", "draft"],
];

const payments = [
  [1, 2400000, "2026-03-05", "bank", "Аванс"],
  [2, 900000, "2026-04-06", "bank", "II квартал"],
  [3, 1000000, "2026-05-13", "card", ""],
  [1, 2400000, "2026-07-02", "bank", "Остаточний розрахунок"],
  [2, 900000, "2026-07-03", "bank", "III квартал"],
  [3, 450000, "2026-07-15", "cash", ""],
  [4, 1375000, "2026-08-05", "bank", "Аванс 50%"],
  [5, 400000, "2026-09-03", "bank", ""],
  [2, 900000, "2026-10-02", "bank", "IV квартал"],
  [7, 2000000, "2026-10-07", "bank", "Аванс"],
  [7, 1420050, "2026-11-20", "bank", "Перший етап"],
  [4, 500000, "2026-12-04", "card", ""],
];

const installments = [
  [2, "2026-04-05", 900000],
  [2, "2026-07-05", 900000],
  [2, "2026-10-05", 900000],
  [2, "2027-01-05", 900000],
  [4, "2026-08-05", 1375000],
  [4, "2026-12-25", 1375000],
  [7, "2026-10-10", 2000000],
  [7, "2026-11-20", 1420050],
  [7, "2026-12-10", 1500000],
  [7, "2027-02-20", 1500000],
];

const addClient = db.prepare(
  "INSERT INTO clients (type, name, code, contact, phone, email, address, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
);
const addContract = db.prepare(
  "INSERT INTO contracts (number, client_id, subject, amount, start_date, end_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)"
);
const addPayment = db.prepare(
  "INSERT INTO payments (contract_id, amount, date, method, note) VALUES (?, ?, ?, ?, ?)"
);
const addInstallment = db.prepare(
  "INSERT INTO installments (contract_id, date, amount) VALUES (?, ?, ?)"
);

// Ідентифікатори беремо з бази: після видалення записів вони не починаються з 1
db.exec("BEGIN");
const clientIds = clients.map((item) => addClient.run(...item).lastInsertRowid);
const contractIds = contracts.map(
  ([number, client, ...rest]) => addContract.run(number, clientIds[client - 1], ...rest).lastInsertRowid
);
payments.forEach(([contract, ...rest]) => addPayment.run(contractIds[contract - 1], ...rest));
installments.forEach(([contract, ...rest]) => addInstallment.run(contractIds[contract - 1], ...rest));
db.exec("COMMIT");

console.log(`Додано: клієнтів ${clients.length}, договорів ${contracts.length}, платежів ${payments.length}.`);
