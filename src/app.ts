import { PORT } from "#constants.js";
import { V1Routes } from "#routes/index.js";
import express from "express";

const app = express();

app.set("PORT", PORT);
app.set("V1_URI", "/api/v1.0");

V1Routes(app);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

// app.listen(port, () => {
//   console.log(`Example app listening at http://localhost:${port}`);
// });

export default app;
