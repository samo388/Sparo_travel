import "reflect-metadata";
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { readEnvironment } from "../config/environment";
import { ProvisioningError, provisionSuperAdmin } from "./provision-super-admin";

async function run() {
  const { databaseUrl } = readEnvironment(process.env);
  if (!databaseUrl) throw new ProvisioningError("Set DATABASE_URL before provisioning");
  const prisma = new PrismaClient({ datasourceUrl: databaseUrl });
  try {
    await provisionSuperAdmin(prisma, process.env);
    console.log("Initial Super Admin provisioned");
  } finally {
    await prisma.$disconnect();
  }
}

void run().catch((error: unknown) => {
  console.error(error instanceof ProvisioningError ? error.message : "Provisioning failed. Check database configuration and migration status.");
  process.exitCode = 1;
});
