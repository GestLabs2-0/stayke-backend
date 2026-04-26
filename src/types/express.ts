import type { Request, Response } from "express";

import { User } from "#database/models/UserEntity.js";
// import type { Users } from "../database/entities/Users";
// export interface TypedResponse<ResBody> extends Response {
//   json: Send<ResBody, this>;
// }

export interface RequestAPI<P = object, R = object, B = object, Q = object> extends Request<P, R, B, Q> {
  user?: User;
}

export type RequestRegister = RequestAPI<
  object,
  object,
  {
    country: string;
    dni: string;
    documentType: string;
    email: string;
    firstName: string;
    identityAddr: string;
    // address: string;
    image: string;
    lastName: string;
    phone: string;
    privyId: string;
    profileAddr: string;
    reputationAddr: string;
    // documentNumber: string | number;
    wallet: string;
  }
>;

export type ResponseAPI<T = unknown> = Response<ResponseI<T>>;

export interface ResponseI<T = unknown> {
  data?: T;
  message: string | string[];
  status: boolean;
}
