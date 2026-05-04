import { Response } from "express";

import { VerificationProgress } from "#database/models/UserEntity.js";
import { GlobalRepository } from "#database/repositories/globalRepository.js";
import DiditClient from "#services/DiditClient.js";
import { GlobalSolanaService } from "#services/SolanaService.js";
import { RequestRegister, RequestUser, RequestWebhookDidit, ResponseAPI } from "#types/express.js";
import { parseDoctype } from "#utils/parseDocType.js";

const UserRepo = GlobalRepository.userRepository;

export const registerController = async (req: RequestRegister, res: ResponseAPI) => {
  try {
    const { country, dni, documentType, email, firstName, identityAddr, image, lastName, phone, privyId, profileAddr, reputationAddr, wallet } =
      req.body;
    const user = await UserRepo.save(
      UserRepo.create({
        country,
        dni,
        documentType: parseDoctype(documentType),
        email,
        firstName,
        identityAddr,
        image,
        lastName,
        phone,
        privyId,
        reputationProfileAddr: reputationAddr,
        userProfileAddr: profileAddr,
        wallet,
      }),
    );
    res.status(201).json({
      data: user,
      message: "User registered successfully",
      status: true,
    });
  } catch (error) {
    console.log("Error registering user:", error);
    res.status(500).json({
      message: "Error registering user",
      status: false,
    });
  }
};

export const getUserProfile = async (req: RequestUser, res: ResponseAPI) => {
  const { address } = req.params;
  try {
    const user = await UserRepo.findOneBy({ wallet: address });
    if (!user) {
      res.status(404).json({
        message: "User not found",
        status: false,
      });
      return;
    }
    res.json({
      data: user,
      message: "User found succesfully",
      status: true,
    });
  } catch (error) {
    console.log("getUserProfile >", error);
    res.status(500).json({
      message: "Internal Server Error",
      status: false,
    });
  }
};

export const getVerificationUrl = async (req: RequestUser, res: ResponseAPI) => {
  const user = req.user;
  if (!user) {
    res.status(404).json({
      message: "Authentication failed",
      status: false,
    });
    return;
  }

  try {
    if (user.verified == VerificationProgress.Verified) {
      res.status(400).json({
        message: "User already verified",
        status: false,
      });
      return;
    }

    if (user.verified == VerificationProgress.InProgress) {
      res.status(400).json({
        message: "User verification is in progress",
        status: false,
      });
      return;
    }

    const diditSession = await DiditClient.getUserWorkflow(user);
    res.json({
      data: { url: diditSession.url },
      message: "Session generated successfully",
      status: true,
    });
  } catch (error) {
    console.error("Error generating Didit session:", error);
    res.status(500).json({
      message: "Failed to generate Didit session",
      status: false,
    });
  }
};

export const diditWebhookController = async (req: RequestWebhookDidit, res: Response) => {
  try {
    const { status, vendor_data } = req.body;
    const user = await UserRepo.findOneBy({ wallet: vendor_data });

    if (!user) {
      res.status(400).json({ error: "Wrong vendor data" });
      return;
    }

    if (status === "Approved") {
      const verificationSuccess = await GlobalSolanaService.verifyUser(user.identityAddr, user.userProfileAddr);
      if (!verificationSuccess) {
        console.error(`Blockchain verification failed for vendor_data: ${vendor_data}`);
        user.verified = VerificationProgress.Failed;
        await UserRepo.save(user);
        res.status(500).json({ error: "Blockchain verification failed" });
        return;
      }
      user.verified = VerificationProgress.Verified;
    } else if (status === "Declined") {
      console.log(`Didit verification declined for vendor_data: ${vendor_data}`);
      user.verified = VerificationProgress.Failed;
    }
    await UserRepo.save(user);

    res.status(200).send("Webhook received");
  } catch (error) {
    console.error("Webhook processing error:", error);
    res.status(500).json({ error: "Server error" });
  }
};
