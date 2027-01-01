import { Module } from "@nestjs/common";
import { EnvironmentModule } from "./config/environment.module";
import { HealthModule } from "./health/health.module";
import { AuthModule } from "./auth/auth.module";
import { CustomersModule } from "./customers/customers.module";
import { IdentityModule } from "./identity/identity.module";
import { CatalogModule } from "./catalog/catalog.module";

@Module({ imports: [EnvironmentModule, AuthModule, CustomersModule, IdentityModule, HealthModule, CatalogModule] })
export class AppModule {}
