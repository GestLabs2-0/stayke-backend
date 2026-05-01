import { Router } from "express";

import { diditWebhookController, getUserProfile, getVerificationUrl, registerController } from "#controllers/usersController.js";
import { authenticaMiddleware } from "#middleware/authentication.js";
import { diditVerifySignature } from "#middleware/diditVerifySignature.js";

const userRouter = Router();

userRouter.post("/register", registerController);
userRouter.post("/didit-session", authenticaMiddleware, getVerificationUrl);
userRouter.post("/didit-webhook", diditVerifySignature, diditWebhookController);
userRouter.get("/:address", getUserProfile);

export default userRouter;
