import { CreateDateColumn, Entity, UpdateDateColumn } from "typeorm";

@Entity("Core")
export class CoreEntity {
  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
