import { type Express, Router } from "express";

import userRouter from "./userRoutes.js";

export const V1Routes = (app: Express) => {
  const router = Router();

  return app.use(app.get("V1_URI"), router.use("/user", userRouter));
};
