BEGIN;

ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT;

CREATE TABLE "AuthSession" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" CHAR(64) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),
    CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "AuthSession_expiry_after_creation" CHECK ("expiresAt" > "createdAt")
);
CREATE UNIQUE INDEX "AuthSession_tokenHash_key" ON "AuthSession"("tokenHash");
CREATE INDEX "AuthSession_userId_expiresAt_idx" ON "AuthSession"("userId", "expiresAt");
CREATE INDEX "AuthSession_expiresAt_idx" ON "AuthSession"("expiresAt");
ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AuthRateLimit" (
    "key" CHAR(64) NOT NULL,
    "attempts" INTEGER NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "AuthRateLimit_pkey" PRIMARY KEY ("key"),
    CONSTRAINT "AuthRateLimit_positive_attempts" CHECK ("attempts" > 0)
);
CREATE INDEX "AuthRateLimit_expiresAt_idx" ON "AuthRateLimit"("expiresAt");

INSERT INTO "Permission" ("id", "code", "updatedAt")
SELECT gen_random_uuid(), code, CURRENT_TIMESTAMP FROM unnest(ARRAY[
    'destinations.read', 'destinations.create', 'destinations.update', 'destinations.delete',
    'hotels.read', 'hotels.create', 'hotels.update', 'hotels.delete',
    'packages.manage', 'offers.manage', 'bookings.manage', 'cms.manage',
    'users.manage', 'roles.manage'
]) AS permissions(code)
ON CONFLICT ("code") DO NOTHING;

CREATE FUNCTION protect_super_admin_role() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."code" = 'SUPER_ADMIN' AND OLD."isSystem" THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Cannot delete the SUPER_ADMIN role' USING ERRCODE = '23514';
    END IF;
    IF NEW."code" IS DISTINCT FROM OLD."code" OR NEW."id" IS DISTINCT FROM OLD."id" OR NOT NEW."isSystem" THEN
      RAISE EXCEPTION 'Cannot change SUPER_ADMIN role identity' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER role_preserve_super_admin
  BEFORE UPDATE OR DELETE ON "Role" FOR EACH ROW EXECUTE FUNCTION protect_super_admin_role();

COMMIT;
