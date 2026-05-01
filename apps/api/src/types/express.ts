import type { Request, Response } from "express";

import { User } from "#database/models/UserEntity.js";

import { DiditWebhook } from "./diditTypes.js";
import { RegisterUser } from "./userTypes.js";

export interface RequestAPI<P = object, R = object, B = object, Q = object> extends Request<P, R, B, Q> {
  rawBody?: Buffer;
  user?: User;
}

export type RequestRegister = RequestAPI<object, object, RegisterUser>;

export type RequestUser = RequestAPI<{
  address: string;
}>;

export type RequestWebhookDidit = RequestAPI<object, object, DiditWebhook>;

export type ResponseAPI<T = unknown> = Response<ResponseI<T>>;

export type ResponseDiditWebhook = Response<{ error: string }>;

export interface ResponseI<T = unknown> {
  data?: T;
  message: string | string[];
  status: boolean;
}
