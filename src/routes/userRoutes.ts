import { registerController } from "#controllers/usersController.js";
import { Router } from "express";

const userRouter = Router();

userRouter.post("/register", registerController);

export default userRouter;
