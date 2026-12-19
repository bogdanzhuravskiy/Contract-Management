export const CLIENT_TYPES = {
  company: "Юридична особа",
  person: "Фізична особа",
};

export const CONTRACT_STATUSES = {
  draft: "Чернетка",
  active: "Чинний",
  completed: "Виконаний",
  cancelled: "Розірваний",
};

export const isPayable = (status) => ["active", "completed"].includes(status);

export const PAYMENT_METHODS = {
  bank: "Банківський переказ",
  card: "Картка",
  cash: "Готівка",
};

const moneyFormat = new Intl.NumberFormat("uk-UA", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatMoney = (value) => `${moneyFormat.format(value)} ₴`;

export const formatNumber = (value) => new Intl.NumberFormat("uk-UA").format(value);

export const formatDate = (value) => value.split("-").reverse().join(".");

export const today = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// Суму можна вводити з пробілами та комою
export const parseMoney = (value) => Number(String(value).replace(/\s/g, "").replace(",", "."));

export const TEXT_LENGTH = 200;
export const NOTE_LENGTH = 1000;
export const NUMBER_LENGTH = 30;
const MAX_AMOUNT = 1_000_000_000;

export const moneyRules = {
  required: "Вкажіть суму",
  validate: (value) => {
    const isMoney = /^\d+([.,]\d{1,2})?$/.test(String(value).replace(/\s/g, ""));
    if (!isMoney || parseMoney(value) <= 0) return "Введіть суму, наприклад 12500,50";
    return parseMoney(value) <= MAX_AMOUNT || `Не більше ${formatMoney(MAX_AMOUNT)}`;
  },
};

// Варіанти -> список
export const toOptions = (labels) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const USER_ROLES = {
  owner: "Власник",
  admin: "Адміністратор",
  manager: "Менеджер",
};

// Якими ролями може керувати користувач
export const MANAGED_ROLES = { owner: ["admin", "manager"], admin: ["manager"], manager: [] };

export const SCHEDULE_PERIODS = {
  week: "Щотижня",
  month: "Щомісяця",
  quarter: "Щокварталу",
};

export const toInput = (amount) => String(amount).replace(".", ",");

export const toKopecks = (amount) => Math.round(amount * 100);

const compactFormat = new Intl.NumberFormat("uk-UA", { notation: "compact" });

export const formatCompact = (value) => compactFormat.format(value);

export const formatMonth = (value, length) => {
  const [year, month] = value.split("-");
  const name = new Date(year, month - 1).toLocaleDateString("uk-UA", { month: length });
  return length === "short" ? name.replace(".", "") : `${name} ${year}`;
};

// Якщо у місяці немає такого дня, береться останній
export const addPeriod = (value, period, count) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (period === "week") {
    date.setUTCDate(day + count * 7);
  } else {
    const months = month - 1 + count * (period === "quarter" ? 3 : 1);
    const lastDay = new Date(Date.UTC(year, months + 1, 0)).getUTCDate();
    date.setTime(Date.UTC(year, months, Math.min(day, lastDay)));
  }
  return date.toISOString().slice(0, 10);
};

export const requiredRules = {
  validate: (value) => value.trim() !== "" || "Поле обов'язкове для заповнення",
};

export const passwordRules = {
  required: "Поле обов'язкове для заповнення",
  minLength: { value: 8, message: "Мінімальна кількість символів - 8" },
};
