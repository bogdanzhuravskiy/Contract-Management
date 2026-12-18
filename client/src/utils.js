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

export const formatDate = (value) => value.split("-").reverse().join(".");

export const today = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// Суму можна вводити з пробілами та комою
export const parseMoney = (value) => Number(String(value).replace(/\s/g, "").replace(",", "."));

export const moneyRules = {
  required: "Вкажіть суму",
  validate: (value) => {
    const isMoney = /^\d+([.,]\d{1,2})?$/.test(String(value).replace(/\s/g, ""));
    return (isMoney && parseMoney(value) > 0) || "Введіть суму, наприклад 12500,50";
  },
};

// Варіанти -> список
export const toOptions = (labels) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

// Пошук
export const matches = (query, ...fields) => {
  const text = query.trim().toLowerCase();
  return fields.some((field) => String(field).toLowerCase().includes(text));
};
