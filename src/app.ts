import { PORT } from "#constants.js";
import { V1Routes } from "#routes/index.js";
import express from "express";
import { Request, Response } from "express";

const app = express();

app.set("PORT", PORT);
app.set("V1_URI", "/api/v1.0");

app.use(express.json);

V1Routes(app);

app.all("/status", (req: Request, res: Response) => {
  res.status(200).json({
    message: "Active and running server!",
    status: true,
  });
});

app.all("/*rest", (req: Request, res: Response) => {
  res.status(404).json({
    error: "404 - requested resource not found",
  });
});

export default app;
