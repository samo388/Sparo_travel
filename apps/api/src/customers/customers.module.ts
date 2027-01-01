import { Module } from "@nestjs/common";
import { PrismaModule } from "../database/prisma.module";
import { CustomerController } from "./customer.controller";

@Module({ imports: [PrismaModule], controllers: [CustomerController] })
export class CustomersModule {}
