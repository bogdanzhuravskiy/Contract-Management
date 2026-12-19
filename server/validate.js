// Такі самі межі задано у формах (client/src/utils.js)
const TEXT_LENGTH = 200;
const NOTE_LENGTH = 1000;
const MAX_AMOUNT = 1_000_000_000;

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const text = (value) => (typeof value === "string" ? value.trim() : "");

const optional = (value, label, maxLength = TEXT_LENGTH) => {
  const result = text(value);
  if (result.length > maxLength) {
    throw new ApiError(400, `Поле «${label}» може містити не більше ${maxLength} символів`);
  }
  return result;
};

const required = (value, label) => {
  const result = optional(value, label);
  if (!result) throw new ApiError(400, `Заповніть поле «${label}»`);
  return result;
};

const oneOf = (value, options, label) => {
  if (!options.includes(value)) {
    throw new ApiError(400, `Некоректне значення поля «${label}»`);
  }
  return value;
};

const date = (value, label) => {
  const result = required(value, label);
  const parsed = new Date(`${result}T00:00:00Z`);
  const isValid =
    /^\d{4}-\d{2}-\d{2}$/.test(result) &&
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === result;
  if (!isValid) throw new ApiError(400, `Некоректна дата у полі «${label}»`);
  return result;
};

// Переводить гривні у копійки
const money = (value, label) => {
  const number = typeof value === "string" && !value.trim() ? NaN : Number(value);
  const kopecks = Math.round(number * 100);
  if (!Number.isSafeInteger(kopecks) || kopecks <= 0) {
    throw new ApiError(400, `Поле \"${label}\" має бути більшим за нуль`);
  }
  // Більші суми разом виходять за межі точних чисел JavaScript
  if (number > MAX_AMOUNT) {
    throw new ApiError(400, `Поле «${label}» не може перевищувати ${formatMoney(MAX_AMOUNT * 100)}`);
  }
  return kopecks;
};

const formatMoney = (kopecks) =>
  `${(kopecks / 100).toLocaleString("uk-UA", { minimumFractionDigits: 2 })} ₴`;

module.exports = {
  NOTE_LENGTH,
  ApiError,
  text,
  optional,
  required,
  oneOf,
  date,
  money,
  formatMoney,
};
