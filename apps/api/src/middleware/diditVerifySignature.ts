import crypto from "crypto";
import { NextFunction } from "express";

import { DIDIT_KEYS } from "#constants.js";
import { RequestAPI, ResponseDiditWebhook } from "#types/express.js";

export const diditVerifySignature = (req: RequestAPI, res: ResponseDiditWebhook, next: NextFunction) => {
  const signature = req.headers["x-signature-v2"] as string;
  const signatureSimple = req.get("X-Signature-Simple");

  if (!signature) {
    res.status(400).json({ error: "Missing signature" });
    return;
  }

  const rawBody = req.rawBody;
  if (!rawBody) {
    res.status(400).json({ error: "Missing body" });
    return;
  }

  const expectedSignature = crypto.createHmac("sha256", DIDIT_KEYS.WEBHOOK_SECRET).update(rawBody).digest("hex");

  if (signature == expectedSignature) {
    console.log("Verified with signature V2");
  } else if (signatureSimple !== expectedSignature) {
    console.log("Verified with simple signature");
  } else {
    res.status(401).json({ error: "Invalid signature" });
    return;
  }
  next();
};
