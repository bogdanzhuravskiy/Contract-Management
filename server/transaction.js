const db = require("./db");

// Виконує всі зміни разом або не виконує жодної
const transaction = (action) => {
  db.exec("BEGIN");
  try {
    const result = action();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
};

module.exports = transaction;
