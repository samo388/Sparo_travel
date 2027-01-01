import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { PrismaClient } from "@prisma/client";
import { createApplication } from "../dist/bootstrap.js";
import { readAuthConfig } from "../dist/auth/auth.config.js";
import { issueCookie } from "../dist/auth/session-cookie.js";
import { PROVISIONED_KEY, provisionSuperAdmin } from "../dist/identity/provision-super-admin.js";

const allowedOrigin = "http://localhost:3000";
const prefix = "/api/v1";
const password = () => randomBytes(24).toString("base64url");

function client(base) {
  let cookie;
  let csrf;
  return {
    async send(method, path, { body, origin = allowedOrigin, omitCsrf = false, cookieOverride, csrfOverride } = {}) {
      const headers = { Origin: origin };
      if (cookieOverride ?? cookie) headers.Cookie = cookieOverride ?? cookie;
      if (!omitCsrf && (csrfOverride ?? csrf)) headers["X-CSRF-Token"] = csrfOverride ?? csrf;
      if (body) headers["Content-Type"] = "application/json";
      const response = await fetch(base + prefix + path, { method, headers, body: body && JSON.stringify(body) });
      const sentCookie = response.headers.get("set-cookie");
      const data = response.status === 204 ? undefined : await response.json();
      if (sentCookie) cookie = sentCookie.split(";")[0];
      if (data?.csrfToken) csrf = data.csrfToken;
      return { status: response.status, data, sentCookie, headers: response.headers };
    },
    cookie: () => cookie,
    csrf: () => csrf,
  };
}

test("production defaults require trusted HTTPS origins and use a secure cookie", () => {
  assert.throws(() => readAuthConfig({ NODE_ENV: "production" }), /AUTH_ALLOWED_ORIGINS/);
  assert.throws(() => readAuthConfig({
    NODE_ENV: "production", AUTH_ALLOWED_ORIGINS: "http://example.test",
  }), /HTTPS/);
  const config = readAuthConfig({ NODE_ENV: "production", AUTH_ALLOWED_ORIGINS: "https://example.test" });
  const expires = new Date();
  issueCookie({ cookie: (name, _, options) => {
    assert.equal(name, "__Host-sparo_session");
    assert.deepEqual(options, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires });
  } }, config, randomBytes(32).toString("base64url"), expires);
});

test("authentication, CSRF, session lifecycle and RBAC work over HTTP", async () => {
  const url = process.env.AUTH_TEST_DATABASE_URL;
  assert.ok(url, "Set AUTH_TEST_DATABASE_URL to the migrated sparo_phase2_test_dev database");
  const target = new URL(url);
  assert.ok(["127.0.0.1", "localhost"].includes(target.hostname) && target.pathname === "/sparo_phase2_test_dev");
  const prisma = new PrismaClient({ datasourceUrl: url });
  let app;
  let fixtureStarted = false;
  const domain = "@" + randomBytes(6).toString("hex") + ".example.test";
  const rolePrefix = "TEST_" + randomBytes(5).toString("hex").toUpperCase();
  const superAccount = { email: "super" + domain, displayName: "Fixture Super Admin", password: password() };
  const customer = { email: "customer" + domain, displayName: "Fixture Customer", password: password() };
  const provisioning = {
    SPARO_SUPER_ADMIN_EMAIL: superAccount.email,
    SPARO_SUPER_ADMIN_NAME: superAccount.displayName,
    SPARO_SUPER_ADMIN_PASSWORD: superAccount.password,
  };
  const previous = { NODE_ENV: process.env.NODE_ENV, DATABASE_URL: process.env.DATABASE_URL,
    AUTH_ALLOWED_ORIGINS: process.env.AUTH_ALLOWED_ORIGINS };
  try {
    assert.equal(await prisma.user.count(), 0);
    assert.equal(await prisma.platformSetting.count({ where: { key: PROVISIONED_KEY } }), 0);
    fixtureStarted = true;
    process.env.NODE_ENV = "test";
    process.env.DATABASE_URL = url;
    process.env.AUTH_ALLOWED_ORIGINS = allowedOrigin;
    app = await createApplication();
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    assert.equal(await prisma.user.count(), 0);
    await assert.rejects(provisionSuperAdmin(prisma, { ...provisioning, SPARO_SUPER_ADMIN_PASSWORD: "Password123456!" }), /strong passphrase/);
    const superId = await provisionSuperAdmin(prisma, provisioning);
    await assert.rejects(provisionSuperAdmin(prisma, provisioning), /already been performed/);
    const superRole = await prisma.role.findUniqueOrThrow({ where: { code: "SUPER_ADMIN" } });

    const admin = client(base);
    const guest = client(base);
    const customerBrowser = client(base);
    const login = (browser, kind, account, options = {}) => browser.send("POST", "/auth/" + kind + "/login", {
      body: { email: account.email, password: account.password }, ...options,
    });
    const expectStatus = async (call, status) => {
      const result = await call;
      assert.equal(result.status, status, result.data?.error?.message);
      return result;
    };

    await expectStatus(guest.send("GET", "/auth/me"), 401);
    await expectStatus(guest.send("GET", "/admin/users"), 401);
    await expectStatus(login(admin, "admin", superAccount, { origin: "https://untrusted.example.test" }), 403);
    const known = await expectStatus(login(admin, "admin", { ...superAccount, password: password() }), 401);
    const unknown = await expectStatus(login(admin, "admin", { ...superAccount, email: "unknown" + domain }), 401);
    assert.equal(known.data.error.message, unknown.data.error.message);
    const adminLogin = await expectStatus(login(admin, "admin", superAccount), 200);
    assert.match(adminLogin.sentCookie, /HttpOnly/i);
    assert.match(adminLogin.sentCookie, /SameSite=Lax/i);
    assert.match(adminLogin.sentCookie, /Path=\//i);
    assert.doesNotMatch(adminLogin.sentCookie, /; Secure/i);
    assert.equal(adminLogin.headers.get("cache-control"), "no-store");
    const adminMe = await expectStatus(admin.send("GET", "/auth/me"), 200);
    assert.equal(adminMe.data.user.isSuperAdmin, true);
    assert.equal(adminMe.data.user.passwordHash, undefined);

    const registration = await expectStatus(customerBrowser.send("POST", "/auth/customer/register", { body: customer }), 202);
    const duplicate = await expectStatus(customerBrowser.send("POST", "/auth/customer/register", { body: customer }), 202);
    assert.deepEqual(registration.data, duplicate.data);
    await expectStatus(login(customerBrowser, "admin", customer), 401);
    await expectStatus(login(guest, "customer", superAccount), 401);
    await expectStatus(login(customerBrowser, "customer", customer), 200);
    const customerMe = await expectStatus(customerBrowser.send("GET", "/auth/me"), 200);
    assert.deepEqual(customerMe.data.user.permissions, []);
    await expectStatus(customerBrowser.send("GET", "/admin/roles"), 403);
    await expectStatus(admin.send("GET", "/customer/profile"), 403);

    await expectStatus(customerBrowser.send("PATCH", "/customer/profile", { body: { locale: "EN" }, omitCsrf: true }), 403);
    await expectStatus(customerBrowser.send("PATCH", "/customer/profile", { body: { locale: "EN" }, csrfOverride: admin.csrf() }), 403);
    await expectStatus(customerBrowser.send("PATCH", "/customer/profile", {
      body: { locale: "EN" }, origin: "https://untrusted.example.test",
    }), 403);
    await expectStatus(customerBrowser.send("PATCH", "/customer/profile", { body: { kind: "ADMIN" } }), 400);
    const updated = await expectStatus(customerBrowser.send("PATCH", "/customer/profile", {
      body: { locale: "EN", displayName: "Updated customer" },
    }), 200);
    assert.equal(updated.data.user.displayName, "Updated customer");
    const profile = await expectStatus(customerBrowser.send("GET", "/customer/profile"), 200);
    assert.equal(profile.data.user.email, customer.email);

    const firstCookie = customerBrowser.cookie();
    const firstSessions = await expectStatus(customerBrowser.send("GET", "/auth/sessions"), 200);
    assert.equal(firstSessions.data.length, 1);
    assert.equal(firstSessions.data[0].tokenHash, undefined);
    await expectStatus(admin.send("DELETE", "/auth/sessions/" + firstSessions.data[0].id), 404);
    await expectStatus(login(customerBrowser, "customer", customer), 200);
    assert.notEqual(customerBrowser.cookie(), firstCookie);
    await expectStatus(guest.send("GET", "/auth/me", { cookieOverride: firstCookie }), 401);

    const parallel = client(base);
    await expectStatus(login(parallel, "customer", customer), 200);
    const sessions = await expectStatus(customerBrowser.send("GET", "/auth/sessions"), 200);
    const other = sessions.data.find(({ current }) => !current);
    await expectStatus(customerBrowser.send("DELETE", "/auth/sessions/" + other.id), 204);
    await expectStatus(parallel.send("GET", "/auth/me"), 401);
    await expectStatus(login(parallel, "customer", customer), 200);
    await expectStatus(customerBrowser.send("POST", "/auth/logout-all"), 204);
    await expectStatus(parallel.send("GET", "/auth/me"), 401);
    await expectStatus(customerBrowser.send("GET", "/auth/me"), 401);
    await expectStatus(login(customerBrowser, "customer", customer), 200);
    const expiry = await expectStatus(customerBrowser.send("GET", "/auth/sessions"), 200);
    await prisma.authSession.update({ where: { id: expiry.data[0].id }, data: {
      createdAt: new Date(Date.now() - 120_000), expiresAt: new Date(Date.now() - 60_000),
    } });
    await expectStatus(customerBrowser.send("GET", "/auth/me"), 401);
    await expectStatus(login(customerBrowser, "customer", customer), 200);
    await expectStatus(customerBrowser.send("POST", "/auth/logout"), 204);
    await expectStatus(customerBrowser.send("GET", "/auth/me"), 401);

    const manager = { email: "manager" + domain, displayName: "Manager", password: password() };
    const operator = { email: "operator" + domain, displayName: "Operator", password: password() };
    const managerId = (await expectStatus(admin.send("POST", "/admin/users", { body: manager }), 201)).data.id;
    const operatorId = (await expectStatus(admin.send("POST", "/admin/users", { body: operator }), 201)).data.id;
    const operatorBrowser = client(base);
    const managerBrowser = client(base);
    await expectStatus(login(operatorBrowser, "admin", operator), 200);
    await expectStatus(login(managerBrowser, "admin", manager), 200);
    await expectStatus(managerBrowser.send("GET", "/admin/roles"), 403);
    await expectStatus(managerBrowser.send("GET", "/admin/users"), 403);

    const roleId = (await expectStatus(admin.send("POST", "/admin/roles", {
      body: { code: rolePrefix, name: "Role manager" },
    }), 201)).data.id;
    await expectStatus(admin.send("PATCH", "/admin/roles/" + roleId, { body: { name: "Updated role" } }), 200);
    const rolePermission = (id, code) => "/admin/roles/" + id + "/permissions/" + code;
    const userRole = (id, role) => "/admin/users/" + id + "/roles/" + role;
    await expectStatus(admin.send("PUT", rolePermission(roleId, "no.such.permission")), 400);
    await expectStatus(admin.send("PUT", rolePermission(roleId, "fake.manage")), 404);
    await expectStatus(admin.send("PUT", rolePermission(superRole.id, "users.manage")), 403);
    await expectStatus(admin.send("PATCH", "/admin/roles/" + superRole.id, { body: { name: "Changed" } }), 403);
    await expectStatus(admin.send("PUT", rolePermission(roleId, "roles.manage")), 204);
    await expectStatus(admin.send("PUT", userRole(managerId, roleId)), 204);
    await expectStatus(managerBrowser.send("GET", "/admin/roles"), 200);
    await expectStatus(managerBrowser.send("GET", "/admin/permissions"), 200);
    await expectStatus(managerBrowser.send("GET", "/admin/users"), 403);
    await expectStatus(managerBrowser.send("PUT", rolePermission(roleId, "users.manage")), 403);
    await expectStatus(admin.send("PUT", userRole(customerMe.data.user.id, roleId)), 404);

    await expectStatus(admin.send("PUT", rolePermission(roleId, "users.manage")), 204);
    await expectStatus(managerBrowser.send("GET", "/admin/users"), 200);
    await expectStatus(managerBrowser.send("PUT", userRole(operatorId, superRole.id)), 403);
    await expectStatus(managerBrowser.send("PUT", userRole(managerId.toUpperCase(), roleId)), 403);
    await expectStatus(admin.send("DELETE", rolePermission(roleId, "users.manage")), 204);
    await expectStatus(managerBrowser.send("GET", "/admin/users"), 403);
    await expectStatus(admin.send("DELETE", userRole(managerId, roleId)), 204);
    await expectStatus(managerBrowser.send("GET", "/admin/roles"), 403);

    await expectStatus(admin.send("PUT", "/admin/users/" + superId + "/deactivate"), 409);
    await expectStatus(admin.send("DELETE", userRole(superId, superRole.id)), 409);
    await expectStatus(admin.send("PUT", "/admin/users/" + operatorId + "/deactivate"), 204);
    await expectStatus(operatorBrowser.send("GET", "/auth/me"), 401);
    await expectStatus(login(operatorBrowser, "admin", operator), 401);
    await expectStatus(admin.send("PUT", "/admin/users/" + operatorId + "/activate"), 204);
    await expectStatus(operatorBrowser.send("GET", "/auth/me"), 401);
    await expectStatus(login(operatorBrowser, "admin", operator), 200);

    const limited = { email: "limited" + domain, password: password() };
    for (let hit = 0; hit < 12; hit++) await expectStatus(login(guest, "admin", limited), 401);
    await expectStatus(login(guest, "admin", limited), 429);

    const account = await prisma.user.findUnique({ where: { id: superId } });
    assert.match(account.passwordHash, /^\$argon2id\$/);
    const audit = await prisma.auditLog.findMany({ where: { actorId: superId } });
    assert.ok(audit.some(({ action }) => action === "admin.deactivated"));
    assert.ok(audit.some(({ action }) => action === "role.permission_granted"));
    assert.ok(audit.every(({ requestId }) => !!requestId));
    assert.ok(!JSON.stringify(audit).includes(operator.password));

    await expectStatus(admin.send("PUT", userRole(operatorId, superRole.id)), 204);
    const concurrentDeactivations = await Promise.all([
      admin.send("PUT", "/admin/users/" + operatorId + "/deactivate"),
      operatorBrowser.send("PUT", "/admin/users/" + superId + "/deactivate"),
    ]);
    assert.deepEqual(concurrentDeactivations.map(({ status }) => status).sort(), [204, 401]);
    assert.equal(await prisma.user.count({
      where: { isActive: true, roles: { some: { roleId: superRole.id } } },
    }), 1);
  } finally {
    try {
      if (app) await app.close();
      if (fixtureStarted) {
        const users = await prisma.user.findMany({ where: { email: { endsWith: domain } }, select: { id: true } });
        const ids = users.map(({ id }) => id);
        const roles = await prisma.role.findMany({ where: { code: { startsWith: rolePrefix } }, select: { id: true } });
        await prisma.$transaction([
          prisma.auditLog.deleteMany({ where: { OR: [
            { actorId: { in: ids } }, { entityId: { in: [...ids, ...roles.map(({ id }) => id)] } },
          ] } }),
          prisma.platformSetting.deleteMany({ where: { key: PROVISIONED_KEY } }),
          prisma.user.deleteMany({ where: { id: { in: ids } } }),
          prisma.role.deleteMany({ where: { id: { in: roles.map(({ id }) => id) } } }),
          prisma.authRateLimit.deleteMany(),
        ]);
      }
    } finally {
      await prisma.$disconnect();
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  }
});
