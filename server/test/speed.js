// Порівнює першу версію сервера (коміт f28c637, усі записи одразу) з поточною (по 20 записів)
const { execFileSync, fork } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const OLD_COMMIT = "f28c637";
const OLD_FOLDER = path.join(__dirname, "old");
const PAGES = { Клієнти: "/clients", Договори: "/contracts", Платежі: "/payments" };
const ATTEMPTS = 5;

const FILL = `
  WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20000)
  INSERT INTO clients (type, name, phone, email)
  SELECT 'company', 'ТОВ «Клієнт ' || i || '»', '+380610000000', 'c' || i || '@x.example' FROM n;

  WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 50000)
  INSERT INTO contracts (number, client_id, subject, amount, start_date, end_date, status)
  SELECT 'Д-2026/' || i, 1 + i % 20000, 'Супровід сайту ' || i, 1000000 + i, '2026-01-01', '2027-06-30', 'active' FROM n;

  WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 200000)
  INSERT INTO payments (contract_id, amount, date, method, note)
  SELECT 1 + i % 50000, 100000 + i % 900, date('2026-01-01', '+' || (i % 340) || ' days'), 'bank', 'Оплата' FROM n;
`;

// Запускається в окремому процесі для кожної версії
const measure = (folder) => {
  process.env.DB_FILE = path.join(os.tmpdir(), `speed-${process.pid}.db`);
  require(path.join(folder, "db")).exec(FILL);
  const server = require(path.join(folder, "app")).listen(0, "127.0.0.1", async () => {
    const url = `http://127.0.0.1:${server.address().port}/api`;
    const headers = { "Content-Type": "application/json" };
    const owner = { name: "Тест", login: "owner", password: "test-password" };
    const setup = await fetch(`${url}/auth/setup`, { method: "POST", headers, body: JSON.stringify(owner) });
    headers.Cookie = setup.headers.get("set-cookie")?.split(";")[0] || "";

    const result = {};
    for (const [title, page] of Object.entries(PAGES)) {
      const times = [];
      let size = 0;
      for (let i = 0; i < ATTEMPTS; i++) {
        const start = performance.now();
        const response = await fetch(url + page, { headers });
        size = (await response.text()).length;
        times.push(performance.now() - start);
        if (!response.ok) throw new Error(`${page}: ${response.status}`);
      }
      // Медіана з кількох спроб
      const time = times.sort((a, b) => a - b)[Math.floor(ATTEMPTS / 2)];
      result[title] = { time: Math.round(time), size };
    }
    require(path.join(folder, "db")).close();
    fs.rmSync(process.env.DB_FILE, { force: true });
    process.send(result, () => process.exit());
  });
};

const run = (folder) =>
  new Promise((resolve, reject) => {
    const child = fork(__filename, [folder], { execArgv: ["--no-warnings"] });
    child.on("message", resolve);
    child.on("exit", (code) => code && reject(new Error("Вимірювання не вдалося")));
  });

const main = async () => {
  const files = ["app.js", "db.js", "validate.js", "routes/clients.js", "routes/contracts.js", "routes/payments.js"];
  fs.mkdirSync(path.join(OLD_FOLDER, "routes"), { recursive: true });
  try {
    files.forEach((file) => {
      const code = execFileSync("git", ["show", `${OLD_COMMIT}:server/${file}`], { cwd: __dirname });
      fs.writeFileSync(path.join(OLD_FOLDER, file), code);
    });
    console.log("База: 20 000 клієнтів, 50 000 договорів, 200 000 платежів. Зачекайте...");
    const before = await run(OLD_FOLDER);
    const after = await run(path.join(__dirname, ".."));
    const table = {};
    Object.keys(PAGES).forEach((title) => {
      table[title] = {
        "До, мс": before[title].time,
        "Після, мс": after[title].time,
        "До, символів": before[title].size,
        "Після, символів": after[title].size,
      };
    });
    console.table(table);
  } finally {
    fs.rmSync(OLD_FOLDER, { recursive: true, force: true });
  }
};

if (process.argv[2]) measure(process.argv[2]);
else main();
