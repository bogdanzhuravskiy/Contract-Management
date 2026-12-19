const express = require("express");
const path = require("path");
const { requireUser, requireAdmin } = require("./auth");
const setHeaders = require("./headers");

const app = express();
const clientBuild = path.join(__dirname, "..", "client", "dist");

// Справжню адресу клієнта передає лише проксі на цьому ж комп'ютері
app.set("trust proxy", "loopback");
app.disable("x-powered-by");
app.use(setHeaders);
app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api", requireUser);
app.delete("/api/{*path}", requireAdmin);

app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/api/clients", require("./routes/clients"));
app.use("/api/contracts", require("./routes/contracts"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/users", requireAdmin, require("./routes/users"));
app.use("/api/history", requireAdmin, require("./routes/history"));
app.use("/api", (req, res) => {
  res.status(404).json({ message: "Адресу не знайдено" });
});

app.use(express.static(clientBuild));
app.get("/{*page}", (req, res) => {
  res.sendFile("index.html", { root: clientBuild });
});

app.use((error, req, res, next) => {
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    message: status >= 500 ? "Помилка сервера" : error.message,
  });
});

module.exports = app;
