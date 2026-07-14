import { Module } from '@nestjs/common';
import { PassportModule } from "@nestjs/passport";
import { JwtAuthGuard } from "../guards/jwtAuth.guard.js";
import { JwtStrategy } from "./jwt.strategy.js";

@Module({
  imports: [PassportModule.register({ defaultStrategy: "jwt-auth" })],
  providers: [JwtStrategy, JwtAuthGuard],
  exports: [JwtAuthGuard],
})
export class StrategiesModule {}
