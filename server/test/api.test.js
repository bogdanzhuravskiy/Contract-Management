process.env.DB_FILE = ":memory:";

const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../app");

let server;
let url;

const admin = { name: "Адмін", login: "admin", password: "test-password" };
let adminCookie;

const send = (method, path, body, cookie = adminCookie) =>
  fetch(url + path, {
    method,
    headers: { "Content-Type": "application/json", Cookie: cookie || "" },
    body: body && JSON.stringify(body),
  });

const request = async (method, path, body, cookie) => {
  const response = await send(method, path, body, cookie);
  const data = response.status === 204 ? null : await response.json();
  return { status: response.status, data };
};

const getCookie = (response) => response.headers.get("set-cookie")?.split(";")[0];
const logIn = async ({ login, password }) =>
  getCookie(await send("POST", "/auth/login", { login, password }, ""));

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  url = `http://127.0.0.1:${server.address().port}/api`;
  assert.equal((await request("GET", "/auth", null, "")).data.isFirstRun, true);
  adminCookie = getCookie(await send("POST", "/auth/setup", admin, ""));
});

after(() => server.close());

const addClient = async (changes) => {
  const body = { type: "company", name: "ТОВ «Тест»", phone: "+380610000000", ...changes };
  return (await request("POST", "/clients", body)).data;
};

const contractBody = (clientId, changes) => ({
  clientId,
  subject: "Розробка сайту",
  amount: 1000,
  startDate: "2026-01-10",
  endDate: "2026-12-31",
  status: "active",
  ...changes,
});

const addContract = async (changes) => {
  const client = await addClient();
  return (await request("POST", "/contracts", contractBody(client.id, changes))).data;
};

const pay = (contractId, amount, changes) =>
  request("POST", "/payments", { contractId, amount, date: "2026-02-01", method: "bank", ...changes });

test("клієнт: створення, зміна, видалення", async () => {
  const client = await addClient({ name: "  ТОВ «Альфа»  ", code: "12345678" });
  assert.equal(client.name, "ТОВ «Альфа»");

  const updated = await request("PUT", `/clients/${client.id}`, { ...client, name: "ТОВ «Бета»" });
  assert.equal(updated.data.name, "ТОВ «Бета»");

  assert.equal((await request("DELETE", `/clients/${client.id}`)).status, 204);
  assert.equal((await request("GET", `/clients/${client.id}`)).status, 404);
});

test("клієнт: некоректні дані відхиляються", async () => {
  const valid = { type: "company", name: "Тест", phone: "+380610000000" };
  const wrong = [
    { name: " " },
    { phone: "123" },
    { email: "пошта" },
    { code: "123" },
    { type: "person", code: "12345678" },
    { type: "other" },
  ];
  for (const changes of wrong) {
    const { status } = await request("POST", "/clients", { ...valid, ...changes });
    assert.equal(status, 400, JSON.stringify(changes));
  }
});

test("договір: номер присвоюється автоматично в межах року", async () => {
  const first = await addContract({ startDate: "2031-01-01", endDate: "2031-02-01" });
  const second = await addContract({ startDate: "2031-01-01", endDate: "2031-02-01" });
  assert.equal(first.number, "Д-2031/001");
  assert.equal(second.number, "Д-2031/002");
});

test("договір: однаковий номер заборонено", async () => {
  await addContract({ number: "А-1" });
  const client = await addClient();
  const { status } = await request("POST", "/contracts", contractBody(client.id, { number: "А-1" }));
  assert.equal(status, 409);
});

test("договір: некоректні дані відхиляються", async () => {
  const client = await addClient();
  const wrong = [
    { clientId: 99999 },
    { subject: "" },
    { amount: 0 },
    { amount: "сто" },
    { startDate: "2026-02-30" },
    { endDate: "2025-01-01" },
    { status: "other" },
  ];
  for (const changes of wrong) {
    const { status } = await request("POST", "/contracts", contractBody(client.id, changes));
    assert.equal(status, 400, JSON.stringify(changes));
  }
});

test("платіж: залишок перераховується без похибок округлення", async () => {
  const contract = await addContract({ amount: 0.3 });
  await pay(contract.id, 0.1);
  const { status } = await pay(contract.id, 0.2);
  assert.equal(status, 201);

  const { data } = await request("GET", `/contracts/${contract.id}`);
  assert.equal(data.paid, 0.3);
  assert.equal(data.balance, 0);
});

test("платіж: не може перевищувати залишок", async () => {
  const contract = await addContract({ amount: 1000 });
  const { data: payment } = await pay(contract.id, 600);
  assert.equal((await pay(contract.id, 400.01)).status, 409);

  // Редагування: попередня сума цього ж платежу не враховується
  const body = { ...payment, amount: 1000 };
  assert.equal((await request("PUT", `/payments/${payment.id}`, body)).status, 200);
  const over = await request("PUT", `/payments/${payment.id}`, { ...body, amount: 1000.01 });
  assert.equal(over.status, 409);
});

test("платіж: заборонено для чернетки та розірваного договору", async () => {
  for (const status of ["draft", "cancelled"]) {
    const contract = await addContract({ status });
    assert.equal((await pay(contract.id, 100)).status, 409, status);
  }
});

test("договір: сума не може стати меншою за сплачену", async () => {
  const contract = await addContract({ amount: 1000 });
  await pay(contract.id, 700);
  const less = await request("PUT", `/contracts/${contract.id}`, { ...contract, amount: 699 });
  assert.equal(less.status, 409);
  const equal = await request("PUT", `/contracts/${contract.id}`, { ...contract, amount: 700 });
  assert.equal(equal.data.balance, 0);
});

test("пов'язані записи захищені від видалення", async () => {
  const contract = await addContract();
  const { data: payment } = await pay(contract.id, 100);
  assert.equal((await request("DELETE", `/clients/${contract.clientId}`)).status, 409);
  assert.equal((await request("DELETE", `/contracts/${contract.id}`)).status, 409);

  assert.equal((await request("DELETE", `/payments/${payment.id}`)).status, 204);
  assert.equal((await request("DELETE", `/contracts/${contract.id}`)).status, 204);
  assert.equal((await request("DELETE", `/clients/${contract.clientId}`)).status, 204);
});

test("борг клієнта враховує лише чинні та виконані договори", async () => {
  const client = await addClient();
  const add = (changes) => request("POST", "/contracts", contractBody(client.id, changes));
  const { data: active } = await add({ amount: 1000 });
  await add({ amount: 500, status: "completed" });
  await add({ amount: 300, status: "draft" });
  await add({ amount: 200, status: "cancelled" });
  await pay(active.id, 400);

  const { data } = await request("GET", `/clients/${client.id}`);
  assert.equal(data.contractsCount, 4);
  assert.equal(data.debt, 1100);
});

test("невідома адреса API повертає 404", async () => {
  assert.equal((await request("GET", "/unknown")).status, 404);
});

const list = async (path, params) =>
  (await request("GET", `${path}?${new URLSearchParams(params)}`)).data;

test("списки: сторінки не перетинаються і покривають усі записи", async () => {
  for (let i = 1; i <= 45; i++) await addClient({ name: `Сторінка ${i}` });
  const ids = [];
  for (const page of [1, 2, 3]) {
    const data = await list("/clients", { search: "сторінка", sort: "type", page });
    assert.equal(data.total, 45);
    assert.equal(data.pages, 3);
    ids.push(...data.items.map(({ id }) => id));
  }
  assert.equal(ids.length, 45);
  assert.equal(new Set(ids).size, 45);

  assert.equal((await list("/clients", { search: "сторінка", page: 99 })).page, 3);
  assert.equal((await list("/clients", { search: "сторінка", page: "abc" })).page, 1);
});

test("списки: сортування за українською абеткою та числами у тексті", async () => {
  for (const name of ["Ящик", "їжак 10", "Іскра", "Їжак 9", "Ґанок", "Гай", "Єнот", "Ера"]) {
    await addClient({ name, email: "abetka@mail.example" });
  }
  const params = { search: "ABETKA", sort: "name" };
  const names = ["Гай", "Ґанок", "Ера", "Єнот", "Іскра", "Їжак 9", "їжак 10", "Ящик"];
  assert.deepEqual((await list("/clients", params)).items.map(({ name }) => name), names);
  const reversed = await list("/clients", { ...params, order: "desc" });
  assert.deepEqual(reversed.items.map(({ name }) => name), names.reverse());
});

test("списки: небезпечні значення сортування ігноруються", async () => {
  for (const sort of ["id; DROP TABLE clients", "constructor", "__proto__"]) {
    const { status } = await request("GET", `/clients?sort=${encodeURIComponent(sort)}`);
    assert.equal(status, 200);
  }
});

test("договори: відбір за клієнтом, статусом і можливістю оплати", async () => {
  const client = await addClient();
  const add = async (changes) =>
    (await request("POST", "/contracts", contractBody(client.id, changes))).data;
  const open = await add({ status: "active" });
  const paid = await add({ status: "completed" });
  await pay(paid.id, 1000);
  await add({ status: "draft" });

  assert.equal((await list("/contracts", { clientId: client.id })).total, 3);
  assert.equal((await list("/contracts", { clientId: client.id, status: "draft" })).total, 1);
  const payable = await list("/contracts", { clientId: client.id, payable: 1 });
  assert.deepEqual(payable.items.map(({ id }) => id), [open.id]);
});

test("платежі: період і підсумок за всіма сторінками", async () => {
  const contract = await addContract({ amount: 1000 });
  for (let day = 1; day <= 25; day++) {
    await pay(contract.id, 10.1, { date: `2026-03-${String(day).padStart(2, "0")}` });
  }
  const all = await list("/payments", { contractId: contract.id });
  assert.equal(all.items.length, 20);
  assert.equal(all.amount, 252.5);
  const part = { contractId: contract.id, from: "2026-03-05", to: "2026-03-06" };
  assert.equal((await list("/payments", part)).total, 2);
});

test("фільтри: проміжки, тип, спосіб оплати та дата завершення", async () => {
  const name = "Фільтрований";
  const person = await addClient({ name, type: "person" });
  const company = await addClient({ name });
  const add = async (changes) =>
    (await request("POST", "/contracts", contractBody(company.id, changes))).data;
  const first = await add({ amount: 100.5, endDate: "2026-05-31" });
  const second = await add({ amount: 300, endDate: "2026-06-01" });
  await add({ amount: 200, status: "draft" });
  await pay(first.id, 50.25, { method: "cash" });
  await pay(second.id, 100);

  const find = async (path, params) =>
    (await list(path, { search: name, ...params })).items.map(({ id }) => id).sort();
  assert.deepEqual(await find("/clients", { type: "person" }), [person.id]);
  assert.deepEqual(await find("/clients", { contractsCount: "1-3" }), [company.id]);
  assert.deepEqual(await find("/clients", { contractsCount: "-0" }), [person.id]);
  assert.deepEqual(await find("/clients", { debt: "250.25-250.25" }), [company.id]);
  assert.deepEqual(await find("/clients", { debt: "250.26-" }), []);

  assert.deepEqual(await find("/contracts", { amount: "100.5-200" }).then((ids) => ids.length), 2);
  assert.deepEqual(await find("/contracts", { balance: "50.25-200" }), [first.id, second.id]);
  assert.deepEqual(await find("/contracts", { balance: "200-" }), [second.id]);
  assert.deepEqual(await find("/contracts", { endTo: "2026-05-31" }), [first.id]);

  assert.equal((await find("/payments", { method: "cash" })).length, 1);
  assert.equal((await find("/payments", { amount: "50.26-100" })).length, 1);

  // Некоректні значення не обмежують список
  for (const amount of ["abc", "-", "1.2.3-", "5", "1-2-3"]) {
    assert.equal((await find("/payments", { amount })).length, 2, amount);
  }
});

test("фільтри: найбільші значення збігаються зі списками", async () => {
  for (const path of ["/clients", "/contracts", "/payments"]) {
    const { status, data } = await request("GET", `${path}/limits`);
    assert.equal(status, 200);
    for (const [field, value] of Object.entries(data)) {
      const { items } = await list(path, { sort: field, order: "desc" });
      assert.equal(items[0][field], value, `${path} ${field}`);
    }
  }
});

const day = (shift) => {
  const value = new Date();
  value.setDate(value.getDate() + shift);
  const pad = (number) => String(number).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
};

const addManager = async (login) => {
  const manager = { name: "Менеджер", login, role: "manager", password: "manager-password" };
  const { data } = await request("POST", "/users", manager);
  return { ...manager, ...data, cookie: await logIn(manager) };
};

test("вхід: без сесії дані недоступні", async () => {
  for (const path of ["/clients", "/contracts", "/payments", "/dashboard", "/users", "/clients/export"]) {
    assert.equal((await request("GET", path, null, "")).status, 401, path);
    assert.equal((await request("GET", path, null, "session=wrong")).status, 401, path);
  }
  assert.equal((await request("POST", "/auth/setup", admin, "")).status, 409);
});

test("вхід: cookie захищена, після виходу сесія не діє", async () => {
  const { password } = await addManager("cookie");
  const response = await send("POST", "/auth/login", { login: " COOKIE ", password }, "");
  assert.match(response.headers.get("set-cookie"), /HttpOnly/);
  assert.match(response.headers.get("set-cookie"), /SameSite=Strict/);
  const cookie = getCookie(response);
  assert.equal((await request("GET", "/clients", null, cookie)).status, 200);
  await request("POST", "/auth/logout", null, cookie);
  assert.equal((await request("GET", "/clients", null, cookie)).status, 401);
});

test("вхід: після п'яти помилок спроби блокуються", async () => {
  const manager = await addManager("blocked");
  for (let i = 0; i < 5; i++) {
    const wrong = { login: "blocked", password: "wrong" };
    assert.equal((await request("POST", "/auth/login", wrong, "")).status, 400);
  }
  assert.equal((await request("POST", "/auth/login", manager, "")).status, 429);
});

const logInFrom = async (ip, login, password) => {
  const response = await fetch(`${url}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": ip },
    body: JSON.stringify({ login, password }),
  });
  return response.status;
};

test("вхід: блокування діє лише для адреси, з якої були помилки", async () => {
  const { login, password } = await addManager("victim");
  for (let i = 0; i < 5; i++) {
    assert.equal(await logInFrom("10.0.0.1", login, "wrong-password"), 400);
  }
  assert.equal(await logInFrom("10.0.0.1", login, password), 429);
  assert.equal(await logInFrom("10.0.0.2", login, password), 204);
  // Підроблена клієнтом адреса стоїть перед справжньою і не враховується
  assert.equal(await logInFrom("10.0.0.2, 10.0.0.1", login, password), 429);
});

test("вхід: з однієї адреси не можна перебирати багато логінів", async () => {
  const { login, password } = await addManager("twenty");
  assert.equal(await logInFrom("10.0.0.3", login, password), 204);
  for (let i = 0; i < 20; i++) {
    assert.equal(await logInFrom("10.0.0.3", `unknown${i}`, "wrong-password"), 400);
  }
  assert.equal(await logInFrom("10.0.0.3", login, password), 429);
  assert.equal(await logInFrom("10.0.0.4", login, password), 204);
});

test("вхід: блокування знімається через 5 хвилин", async (t) => {
  const { login, password } = await addManager("later");
  for (let i = 0; i < 5; i++) await logInFrom("10.0.0.5", login, "wrong-password");
  assert.equal(await logInFrom("10.0.0.5", login, password), 429);
  const { now } = Date;
  t.mock.method(Date, "now", () => now() + 5 * 60 * 1000);
  assert.equal(await logInFrom("10.0.0.5", login, password), 204);
});

test("вхід: логін і пароль недопустимого формату відхиляються як звичайна помилка", async () => {
  const { login } = await addManager("format");
  const message = "Неправильний логін або пароль";
  const bad = [
    { login, password: "short" },
    { login, password: "x".repeat(101) },
    { login, password: 12345678 },
    { login: "ab", password: "some-password" },
    { login: "логін", password: "some-password" },
  ];
  for (const body of bad) {
    const { status, data } = await request("POST", "/auth/login", body, "");
    assert.deepEqual([status, data.message], [400, message]);
  }
});

test("вхід: зайві символи після пароля зі 100 знаків не відкидаються", async () => {
  const password = "x".repeat(100);
  const body = { name: "Довгий", login: "long", role: "manager", password };
  assert.equal((await request("POST", "/users", body)).status, 201);
  assert.equal(await logInFrom("10.0.0.6", "long", `${password}y`), 400);
  assert.equal(await logInFrom("10.0.0.6", "long", password), 204);
});

test("ролі: менеджер працює з даними, але не видаляє і не керує користувачами", async () => {
  const { cookie, id } = await addManager("manager");
  const body = { type: "company", name: "ТОВ «Роль»", phone: "+380610000000" };
  const { status, data: client } = await request("POST", "/clients", body, cookie);
  assert.equal(status, 201);
  assert.equal((await request("DELETE", `/clients/${client.id}`, null, cookie)).status, 403);
  assert.equal((await request("GET", "/users", null, cookie)).status, 403);
  const raise = { name: "М", login: "manager", role: "admin" };
  assert.equal((await request("PUT", `/users/${id}`, raise, cookie)).status, 403);
  assert.equal((await request("DELETE", `/clients/${client.id}`)).status, 204);
});

test("користувачі: правила та відсутність пароля у відповідях", async () => {
  const manager = await addManager("second");
  const { data } = await request("GET", "/users");
  assert.ok(!JSON.stringify(data).includes("password"));

  const bad = [{ login: "ab" }, { login: "логін" }, { password: "short" }, { role: "boss" }, { name: "" }];
  for (const changes of bad) {
    const body = { ...manager, login: "third", ...changes };
    assert.equal((await request("POST", "/users", body)).status, 400, JSON.stringify(changes));
  }
  assert.equal((await request("POST", "/users", manager)).status, 409);

  const me = data.items.find(({ login }) => login === "admin");
  assert.equal((await request("PUT", `/users/${me.id}`, { ...me, role: "manager" })).status, 409);
  assert.equal((await request("DELETE", `/users/${me.id}`)).status, 409);

  // Новий пароль завершує інші сесії користувача
  await request("PUT", `/users/${manager.id}`, { ...manager, password: "new-password" });
  assert.equal((await request("GET", "/clients", null, manager.cookie)).status, 401);
  assert.ok(await logIn({ login: "second", password: "new-password" }));

  const cookie = await logIn({ login: "second", password: "new-password" });
  await request("DELETE", `/users/${manager.id}`);
  assert.equal((await request("GET", "/clients", null, cookie)).status, 401);
});

test("графік: платежі погашають його по черзі, прострочка рахується", async () => {
  const contract = await addContract({ amount: 900, startDate: day(-60), endDate: day(60) });
  const items = [
    { date: day(-1), amount: 300 },
    { date: day(-30), amount: 300 },
    { date: day(0), amount: 300 },
  ];
  const path = `/contracts/${contract.id}`;
  assert.equal((await request("GET", path)).data.overdue, 0);
  assert.equal((await request("PUT", `${path}/schedule`, { items })).status, 200);

  await pay(contract.id, 400);
  const { data } = await request("GET", path);
  assert.deepEqual(data.schedule.map(({ status }) => status), ["paid", "overdue", "planned"]);
  assert.deepEqual(data.schedule.map(({ paid }) => paid), [300, 100, 0]);
  assert.equal(data.overdue, 200);

  const overdue = await list("/contracts", { overdue: 1, clientId: contract.clientId });
  assert.equal(overdue.total, 1);
  await request("PUT", path, { ...contract, status: "cancelled" });
  assert.equal((await request("GET", path)).data.overdue, 0);
});

test("графік: сума має збігатися з договором", async () => {
  const contract = await addContract({ amount: 100 });
  const path = `/contracts/${contract.id}/schedule`;
  const wrong = [
    [{ date: "2026-02-01", amount: 99.99 }],
    [{ date: "2025-01-01", amount: 100 }],
    [{ date: "2026-02-01", amount: 150 }, { date: "2026-02-01", amount: -50 }],
    "графік",
    [null],
  ];
  for (const items of wrong) {
    assert.equal((await request("PUT", path, { items })).status, 400, JSON.stringify(items));
  }
  assert.equal((await request("PUT", path, { items: [] })).status, 200);
});

test("графік: зміна суми договору перераховує графік без втрати копійок", async () => {
  const contract = await addContract({ amount: 100 });
  const path = `/contracts/${contract.id}`;
  const items = [33.33, 33.33, 33.34].map((amount, i) => ({ date: `2026-0${i + 2}-01`, amount }));
  await request("PUT", `${path}/schedule`, { items });
  await request("PUT", path, { ...contract, amount: 77.77 });
  const { schedule } = (await request("GET", path)).data;
  const total = schedule.reduce((sum, { amount }) => sum + Math.round(amount * 100), 0);
  assert.equal(total, 7777);

  assert.equal((await request("PUT", path, { ...contract, amount: 0.01 })).status, 409);
  assert.equal((await request("GET", path)).data.amount, 77.77);
  assert.equal((await request("DELETE", path)).status, 204);
});

test("прострочка без графіка: після дати завершення", async () => {
  const late = await addContract({ amount: 500, startDate: day(-30), endDate: day(-1) });
  const last = await addContract({ amount: 500, startDate: day(-30), endDate: day(0) });
  assert.equal((await request("GET", `/contracts/${late.id}`)).data.overdue, 500);
  assert.equal((await request("GET", `/contracts/${last.id}`)).data.overdue, 0);
});

test("огляд: показники відповідають спискам", async () => {
  const contract = await addContract({ amount: 700, startDate: day(-5), endDate: day(3) });
  await pay(contract.id, 200, { date: day(0) });
  const { data } = await request("GET", "/dashboard");
  assert.equal(data.months.length, 12);
  assert.equal(data.months.at(-1).month, day(0).slice(0, 7));
  assert.equal(data.received, data.months.at(-1).amount);
  assert.ok(data.received >= 200);
  assert.equal(data.overdueCount, (await list("/contracts", { overdue: 1 })).total);
  assert.equal(data.active, (await list("/contracts", { status: "active" })).total);
  const next = data.upcoming.find(({ id }) => id === contract.id);
  assert.equal(next.amount, 500);
  assert.equal(next.date, day(3));
});

test("експорт: усі знайдені записи, захист від формул", async () => {
  for (let i = 0; i < 25; i++) await addClient({ name: `Експорт ${i}` });
  await addClient({ name: '=Експорт "А"; Б' });
  const response = await send("GET", `/clients/export?${new URLSearchParams({ search: "експорт" })}`);
  assert.match(response.headers.get("content-type"), /text\/csv/);
  assert.match(response.headers.get("content-disposition"), /clients\.csv/);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  const lines = bytes.toString().split("\r\n");
  assert.equal(lines.length, 27);
  assert.ok(lines[1].startsWith('"\t=Експорт ""А""; Б";'));
});

const addUser = async (login, role, cookie) => {
  const body = { name: login, login, role, password: "some-password" };
  const { status, data } = await request("POST", "/users", body, cookie);
  return { status, ...body, ...data };
};

test("власник: єдиний, керує адміністраторами, інші його не змінюють", async () => {
  const { data } = await request("GET", "/users");
  const owner = data.items.find(({ login }) => login === "admin");
  assert.equal(owner.role, "owner");
  assert.equal((await addUser("owner2", "owner")).status, 400);

  const first = await addUser("chief1", "admin");
  const second = await addUser("chief2", "admin");
  const worker = await addUser("worker1", "manager");
  const cookie = await logIn(first);

  // Адміністратор керує лише менеджерами
  assert.equal((await addUser("chief3", "admin", cookie)).status, 403);
  const mine = await addUser("worker2", "manager", cookie);
  assert.equal(mine.status, 201);
  for (const user of [owner, second]) {
    const path = `/users/${user.id}`;
    const body = { name: "Х", login: user.login, role: "manager", password: "hacked-password" };
    assert.equal((await request("PUT", path, body, cookie)).status, 403);
    assert.equal((await request("DELETE", path, null, cookie)).status, 403);
  }
  const raise = { ...worker, role: "admin", password: "" };
  assert.equal((await request("PUT", `/users/${worker.id}`, raise, cookie)).status, 403);
  const self = { ...first, role: "owner", password: "" };
  assert.equal((await request("PUT", `/users/${first.id}`, self, cookie)).status, 409);
  assert.equal((await request("DELETE", `/users/${mine.id}`, null, cookie)).status, 204);

  // Власник може змінити роль або видалити будь-кого, крім себе
  assert.equal((await request("PUT", `/users/${worker.id}`, raise)).data.role, "admin");
  const makeOwner = { ...second, role: "owner", password: "" };
  assert.equal((await request("PUT", `/users/${second.id}`, makeOwner)).status, 400);
  for (const { id } of [first, second, worker]) {
    assert.equal((await request("DELETE", `/users/${id}`)).status, 204);
  }
});

test("власний пароль: потрібен поточний, сеанс не переривається", async () => {
  const manager = await addManager("self");
  const change = (body) => request("PUT", "/auth/password", body, manager.cookie);

  assert.equal((await change({ currentPassword: "wrong", password: "new-password" })).status, 400);
  assert.equal((await change({ password: "new-password" })).status, 400);
  assert.equal((await change({ currentPassword: manager.password, password: "short" })).status, 400);
  const same = { currentPassword: manager.password, password: manager.password };
  assert.equal((await change(same)).status, 400);
  assert.equal(
    (await change({ currentPassword: manager.password, password: "new-password" })).status,
    204
  );
  assert.equal((await request("GET", "/clients", null, manager.cookie)).status, 200);
  assert.ok(await logIn({ login: "self", password: "new-password" }));
  assert.equal((await request("PUT", "/auth/password", {}, "")).status, 401);
});

test("вхід: новий сеанс завершує попередній лише цього користувача", async () => {
  const first = await addManager("single");
  const other = await addManager("neighbour");
  const status = async (cookie) => (await request("GET", "/auth", null, cookie)).data;
  assert.equal((await status(first.cookie)).user.login, "single");

  // Невдалий вхід не впливає на чинний сеанс
  await request("POST", "/auth/login", { login: "single", password: "wrong" }, "");
  assert.equal((await status(first.cookie)).isReplaced, false);

  const second = await logIn(first);
  assert.equal((await request("GET", "/clients", null, first.cookie)).status, 401);
  assert.deepEqual(await status(first.cookie), { user: null, isFirstRun: false, isReplaced: true });
  assert.equal((await status(second)).user.login, "single");
  assert.equal((await status(other.cookie)).user.login, "neighbour");
  assert.equal((await status("")).isReplaced, false);

  await request("POST", "/auth/logout", null, first.cookie);
  assert.equal((await status(first.cookie)).isReplaced, false);
  assert.equal((await status(second)).user.login, "single");
});

test("клієнт: код не повторюється", async () => {
  const client = await addClient({ code: "77777777", name: "ТОВ «Перше»" });
  const body = { type: "company", name: "Копія", phone: "+380610000000", code: "77777777" };
  const { status, data } = await request("POST", "/clients", body);
  assert.equal(status, 409);
  assert.match(data.message, /ТОВ «Перше»/);

  assert.equal((await request("PUT", `/clients/${client.id}`, client)).status, 200);
  const other = await addClient();
  const copy = { ...other, code: "77777777" };
  assert.equal((await request("PUT", `/clients/${other.id}`, copy)).status, 409);
});

test("акт звірки: сальдо, обороти та відбір договорів", async () => {
  const client = await addClient();
  const add = async (changes) =>
    (await request("POST", "/contracts", contractBody(client.id, changes))).data;
  const old = await add({ amount: 100.1, startDate: "2025-11-01" });
  const current = await add({ amount: 200.2, startDate: "2026-02-01" });
  await add({ amount: 999, startDate: "2026-02-01", status: "draft" });
  await add({ amount: 500, startDate: "2026-04-01" });
  await pay(old.id, 40.05, { date: "2025-12-31" });
  await pay(old.id, 60.05, { date: "2026-01-01" });
  await pay(current.id, 100, { date: "2026-03-31" });
  await pay(current.id, 50, { date: "2026-04-01" });

  const act = (from, to) => request("GET", `/clients/${client.id}/act?from=${from}&to=${to}`);
  const { data } = await act("2026-01-01", "2026-03-31");
  assert.equal(data.opening, 60.05);
  assert.equal(data.charged, 200.2);
  assert.equal(data.paid, 160.05);
  assert.equal(data.closing, 100.2);
  assert.deepEqual(data.items.map(({ type }) => type), ["payment", "contract", "payment"]);

  // Наступний період починається із сальдо попереднього
  assert.equal((await act("2026-04-01", "2026-12-31")).data.opening, 100.2);
  const { debt } = (await request("GET", `/clients/${client.id}`)).data;
  assert.equal((await act("2026-04-01", "2026-12-31")).data.closing, debt);

  assert.equal((await act("2026-02-01", "2026-01-01")).status, 400);
  assert.equal((await act("", "2026-01-01")).status, 400);
  assert.equal((await request("GET", "/clients/99999/act?from=2026-01-01&to=2026-01-02")).status, 404);
});

test("договори, що завершуються: лише чинні в межах 30 днів", async () => {
  const client = await addClient();
  const add = async (shift, status = "active") => {
    const body = contractBody(client.id, { startDate: day(-60), endDate: day(shift), status });
    return (await request("POST", "/contracts", body)).data.id;
  };
  const expected = [await add(0), await add(30)];
  await add(-1);
  await add(31);
  await add(5, "completed");

  const { items } = await list("/contracts", { ending: 1, clientId: client.id });
  assert.deepEqual(items.map(({ id }) => id).sort(), expected.sort());
  const { data } = await request("GET", "/dashboard");
  assert.equal(data.endingCount, (await list("/contracts", { ending: 1 })).total);
  assert.equal(data.ending[0].endDate, day(0));
});

test("журнал: хто і що змінив, без паролів, доступ лише адміністраторам", async () => {
  const manager = await addManager("writer");
  const body = { type: "company", name: "Журнальний", phone: "+380610000000" };
  const { data: client } = await request("POST", "/clients", body, manager.cookie);
  const path = `/clients/${client.id}`;
  await request("PUT", path, client, manager.cookie);
  await request("PUT", path, { ...client, phone: "+380999999999" }, manager.cookie);
  await request("PUT", path, { ...client, phone: "1" }, manager.cookie);
  await request("DELETE", path);

  const { items } = await list("/history", { search: "журнальний" });
  assert.deepEqual(items.map(({ action }) => action), ["delete", "update", "create"]);
  assert.equal(items[1].userName, "Менеджер (writer)");
  assert.deepEqual(items[1].changes, [["Телефон", "+380610000000", "+380999999999"]]);
  assert.equal(items[0].userName, "Адмін (admin)");

  const contract = await addContract({ amount: 100, number: "Ж-1" });
  await request("PUT", `/contracts/${contract.id}`, { ...contract, amount: 150.5 });
  const items2 = [{ date: "2026-02-01", amount: 150.5 }];
  await request("PUT", `/contracts/${contract.id}/schedule`, { items: items2 });
  await pay(contract.id, 10);
  const records = (await list("/history", { search: "ж-1" })).items;
  assert.deepEqual(records.map(({ entity }) => entity), ["payment", "contract", "contract", "contract"]);
  assert.equal(records[2].changes.length, 1);
  assert.equal(records[2].changes[0][0], "Сума");
  assert.match(records[1].changes[0][2], /^01\.02\.2026: 150,50/);

  // Посилання веде на клієнта або договір, поки вони існують
  assert.deepEqual(items.map(({ pageId }) => pageId), [null, null, null]);
  assert.ok(records.every(({ pageId }) => pageId === contract.id));
  await request("PUT", `/contracts/${contract.id}/schedule`, { items: [] });
  const [last] = (await list("/history", { search: "ж-1" })).items;
  assert.equal(last.changes[0][2], "");
  assert.deepEqual((await request("GET", `/contracts/${contract.id}`)).data.schedule, []);

  await request("DELETE", `/users/${manager.id}`);
  const all = await list("/history", { search: "writer" });
  assert.ok(all.total >= 4);
  assert.ok(!JSON.stringify(all).includes("manager-password"));
  assert.equal((await list("/history", { from: day(1) })).total, 0);
  assert.ok((await list("/history", { from: day(0), to: day(0), entity: "user" })).total > 0);

  const reader = await addManager("reader");
  assert.equal((await request("GET", "/history", null, reader.cookie)).status, 403);
  assert.equal((await request("DELETE", "/history/1")).status, 404);
});

test("межі: завеликі суми відхиляються, зведення не ламається", async () => {
  const client = await addClient();
  const create = (amount) => request("POST", "/contracts", contractBody(client.id, { amount }));
  assert.equal((await create(1_000_000_000.01)).status, 400);
  assert.equal((await create(90_000_000_000_000)).status, 400);
  for (let i = 0; i < 3; i++) assert.equal((await create(1_000_000_000)).status, 201);
  for (const path of ["/clients", "/dashboard", "/clients/limits", `/clients/${client.id}`]) {
    assert.equal((await request("GET", path)).status, 200, path);
  }
});

test("межі: довгі тексти відхиляються", async () => {
  const body = { type: "company", name: "Межа", phone: "+380610000000" };
  const bad = [
    { name: "x".repeat(201) },
    { contact: "x".repeat(201) },
    { address: "x".repeat(201) },
    { note: "x".repeat(1001) },
    { email: `a@${".".repeat(50000)}@` },
  ];
  for (const changes of bad) {
    assert.equal((await request("POST", "/clients", { ...body, ...changes })).status, 400);
  }
  const longest = { name: "x".repeat(200), note: "x".repeat(1000) };
  assert.equal((await request("POST", "/clients", { ...body, ...longest })).status, 201);
});

test("договір: великий номер, введений вручну, не ламає автоматичну нумерацію", async () => {
  const client = await addClient();
  const create = (number) =>
    request("POST", "/contracts", contractBody(client.id, { number, startDate: "2041-01-01", endDate: "2041-12-31" }));
  assert.equal((await create("")).data.number, "Д-2041/001");
  assert.equal((await create("Д-2041/99999999999999999999")).status, 201);
  assert.equal((await create("Д-2041/5-А")).status, 201);
  assert.equal((await create("")).data.number, "Д-2041/006");
  assert.equal((await create("x".repeat(31))).status, 400);
});

test("захисні заголовки є в усіх відповідях", async () => {
  for (const path of ["/clients", "/auth", "/unknown"]) {
    const { headers } = await send("GET", path);
    assert.match(headers.get("content-security-policy"), /default-src 'self'/);
    assert.equal(headers.get("x-frame-options"), "DENY");
    assert.equal(headers.get("x-content-type-options"), "nosniff");
    assert.equal(headers.get("x-powered-by"), null);
  }
});
