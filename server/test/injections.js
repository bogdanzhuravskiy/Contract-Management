// Підставляє типові SQL-ін'єкції в усі параметри запитів. Працює на тимчасовій базі в пам'яті
process.env.DB_FILE = ":memory:";
const app = require("../app");

const VALUES = [
  "' OR '1'='1",
  "1 OR 1=1",
  "1; DROP TABLE clients",
  "' UNION SELECT id,login,password_hash FROM users--",
  '") OR 1=1--',
  "__proto__",
  "constructor",
  "%",
  "\0",
];

const PARAMS = {
  clients: ["search", "sort", "order", "page", "type", "debt", "contractsCount"],
  contracts: ["search", "sort", "order", "status", "clientId", "amount", "balance", "endTo", "overdue", "ending", "payable"],
  payments: ["search", "sort", "contractId", "method", "from", "to", "amount"],
  history: ["search", "sort", "from", "to", "entity"],
  users: ["search", "sort", "order", "page"],
};

const server = app.listen(0, "127.0.0.1", async () => {
  const url = `http://127.0.0.1:${server.address().port}/api`;
  let cookie = "";
  const send = (method, path, body) =>
    fetch(url + path, {
      method,
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: body && JSON.stringify(body),
    });

  const owner = { name: "Тест", login: "owner", password: "test-password" };
  cookie = (await send("POST", "/auth/setup", owner)).headers.get("set-cookie").split(";")[0];
  const names = ["ТОВ «Перший»", "ТОВ «Другий»", "Robert'); DROP TABLE clients;--"];
  for (const name of names) {
    await send("POST", "/clients", { type: "company", name, phone: "+380610000000" });
  }

  const errors = [];
  const leaks = [];
  const check = async (path, expected) => {
    const response = await send("GET", path);
    if (response.status !== expected) errors.push(`${response.status} ${path}`);
    if (/password|[0-9a-f]{64}/.test(await response.text())) leaks.push(path);
  };

  const report = {};
  for (const [page, params] of Object.entries(PARAMS)) {
    report[page] = 0;
    for (const param of params) {
      for (const value of VALUES) {
        // Значення рядком, масивом та об'єктом
        for (const key of [param, `${param}[]`, `${param}[a]`]) {
          await check(`/${page}?${new URLSearchParams([[key, value], [key, value]])}`, 200);
          report[page]++;
        }
      }
    }
  }
  for (const page of ["clients", "contracts"]) {
    for (const value of VALUES) {
      await check(`/${page}/${encodeURIComponent(value)}`, 404);
      report[page]++;
    }
  }

  const { total } = await (await send("GET", "/clients")).json();
  console.table(report);
  console.log("Усього запитів:          ", Object.values(report).reduce((sum, count) => sum + count, 0));
  console.log("Помилок сервера:         ", errors.length, errors.slice(0, 5));
  console.log("Відповідей із паролями:  ", leaks.length, leaks.slice(0, 5));
  console.log("Клієнтів у базі після:   ", `${total} із ${names.length}`);
  process.exit(errors.length || leaks.length || total !== names.length ? 1 : 0);
});
