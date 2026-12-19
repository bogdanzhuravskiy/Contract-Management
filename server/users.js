const { ApiError, text, required, oneOf } = require("./validate");

const USER_ROLES = { owner: "Власник", admin: "Адміністратор", manager: "Менеджер" };

// Якими ролями може керувати користувач. Власник єдиний, його роль не змінюється
const MANAGED_ROLES = { owner: ["admin", "manager"], admin: ["manager"], manager: [] };

const checkAccess = (user, role) => {
  if (MANAGED_ROLES[user.role].includes(role)) return;
  throw new ApiError(
    403,
    role === "owner"
      ? "Обліковий запис власника може змінювати лише він сам"
      : "Керувати адміністраторами може лише власник"
  );
};

const isLogin = (value) => /^[a-z0-9._-]{3,30}$/.test(value);

const isPassword = (value) =>
  typeof value === "string" && value.length >= 8 && value.length <= 100;

const readUser = (body = {}) => {
  const name = required(body.name, "Ім'я");
  const login = text(body.login).toLowerCase();
  if (!isLogin(login)) {
    throw new ApiError(400, "Логін має містити від 3 до 30 латинських літер або цифр");
  }
  return { name, login };
};

const readRole = (value) => oneOf(value, ["admin", "manager"], "Роль");

const readPassword = (value) => {
  if (!isPassword(value)) {
    throw new ApiError(400, "Пароль має містити від 8 до 100 символів");
  }
  return value;
};

module.exports = { USER_ROLES, checkAccess, isLogin, isPassword, readUser, readRole, readPassword };
