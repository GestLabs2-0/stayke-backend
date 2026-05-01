import { NextFunction } from "express";

import { GlobalRepository } from "#database/repositories/globalRepository.js";
import { privyService } from "#services/PrivyClient.js";
import { RequestAPI, ResponseAPI } from "#types/express.js";

const UserRepo = GlobalRepository.userRepository;

export const authenticaMiddleware = async (req: RequestAPI, res: ResponseAPI, next: NextFunction) => {
  try {
    const bearer = req.headers.authorization;
    const token = bearer?.split(" ")[1];

    if (!token) {
      res.status(401).json({
        message: "Unauthorized access",
        status: false,
      });
      return;
    }

    const privyUser = await privyService.utils().auth().verifyAccessToken(token);
    // privyUser.user_id

    const user = await UserRepo.findOneBy({ privyId: privyUser.user_id });

    if (!user) {
      res.status(401).json({
        message: "Unauthorized access",
        status: false,
      });
      return;
    }

    req.user = user;

    next();
  } catch (error) {
    console.log("Authentication error:", error);
    res.status(401).json({
      message: "Unauthorized access",
      status: false,
    });
    return;
  }
};
