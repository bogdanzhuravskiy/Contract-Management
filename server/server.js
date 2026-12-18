const app = require("./app");

const PORT = 5000;

app.listen(PORT, "127.0.0.1", () => {
  console.log(`Server started: http://localhost:${PORT}`);
});
