import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

import { CoreEntity } from "./CoreEntity.js";

export enum DocType {
  DriversLicense = "DriversLicense",
  IdCard = "IdCard",
  Passport = "Passport",
}

export enum VerificationProgress {
  Failed = "VerificationFailed",
  InProgress = "InProgress",
  NotVerified = "NotVerified",
  Verified = "Verified",
}

@Entity("users")
export class User extends CoreEntity {
  @Column({
    default: false,
    nullable: false,
    type: "boolean",
  })
  banned: boolean;

  @Column({
    length: 2,
    nullable: false,
    type: "varchar",
  })
  country: string;

  @Column({
    nullable: false,
    type: "varchar",
  })
  dni: string;

  @Column({
    enum: DocType,
    nullable: false,
    type: "enum",
  })
  documentType: DocType;

  @Column({
    nullable: false,
    type: "varchar",
    unique: true,
  })
  email: string;

  @Column({
    nullable: false,
    type: "varchar",
  })
  firstName: string;

  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    nullable: false,
    type: "varchar",
  })
  identityAddr: string;

  @Column({
    nullable: true,
    type: "varchar",
  })
  image: string;

  @Column({
    default: false,
    nullable: false,
    type: "boolean",
  })
  isActive: boolean;

  @Column({
    nullable: false,
    type: "varchar",
  })
  lastName: string;

  @Column({
    type: "varchar",
  })
  phone: string;

  @Column({
    nullable: false,
    type: "varchar",
    unique: true,
  })
  privyId: string;

  @Column({
    nullable: false,
    type: "varchar",
    unique: true,
  })
  reputationProfileAddr: string;

  @Column({
    nullable: false,
    type: "varchar",
    unique: true,
  })
  userProfileAddr: string;

  @Column({
    default: VerificationProgress.NotVerified,
    enum: VerificationProgress,
    nullable: false,
    type: "enum",
  })
  verified: VerificationProgress;

  // Pubkey
  @Column({
    nullable: false,
    type: "varchar",
  })
  wallet: string;
}
