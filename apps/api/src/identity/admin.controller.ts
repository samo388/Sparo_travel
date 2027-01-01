import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { type AuthRequest, RequirePermissions } from "../auth/access";
import { CreateAccountDto } from "../auth/auth.dto";
import { ListQuery } from "../common/http/list-query";
import { CreateRoleDto, PermissionParam, UpdateRoleDto } from "./admin.dto";
import { AdminService } from "./admin.service";

const uuid = new ParseUUIDPipe({ version: "4" });
const action = (request: AuthRequest) => ({ actor: request.principal, requestId: request.res?.get("X-Request-Id") });

@ApiTags("Administration")
@Controller("admin")
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @RequirePermissions("roles.manage")
  @Get("roles")
  roles(@Query() query: ListQuery) {
    return this.admin.roles(query);
  }

  @RequirePermissions("roles.manage")
  @Post("roles")
  createRole(@Req() request: AuthRequest, @Body() input: CreateRoleDto) {
    return this.admin.createRole(action(request), input);
  }

  @RequirePermissions("roles.manage")
  @Patch("roles/:id")
  updateRole(@Req() request: AuthRequest, @Param("id", uuid) id: string, @Body() input: UpdateRoleDto) {
    return this.admin.updateRole(action(request), id, input);
  }

  @RequirePermissions("roles.manage")
  @Get("permissions")
  permissions(@Query() query: ListQuery) {
    return this.admin.permissions(query);
  }

  @RequirePermissions("roles.manage")
  @HttpCode(204)
  @Put("roles/:roleId/permissions/:code")
  grantPermission(@Req() request: AuthRequest, @Param() permission: PermissionParam) {
    return this.admin.setPermission(action(request), permission.roleId, permission.code, true);
  }

  @RequirePermissions("roles.manage")
  @HttpCode(204)
  @Delete("roles/:roleId/permissions/:code")
  revokePermission(@Req() request: AuthRequest, @Param() permission: PermissionParam) {
    return this.admin.setPermission(action(request), permission.roleId, permission.code, false);
  }

  @RequirePermissions("users.manage")
  @Get("users")
  users(@Query() query: ListQuery) {
    return this.admin.users(query);
  }

  @RequirePermissions("users.manage")
  @Post("users")
  createUser(@Req() request: AuthRequest, @Body() input: CreateAccountDto) {
    return this.admin.createUser(action(request), input);
  }

  @RequirePermissions("users.manage")
  @HttpCode(204)
  @Put("users/:id/roles/:roleId")
  assignRole(@Req() request: AuthRequest, @Param("id", uuid) id: string, @Param("roleId", uuid) roleId: string) {
    return this.admin.setRole(action(request), id, roleId, true);
  }

  @RequirePermissions("users.manage")
  @HttpCode(204)
  @Delete("users/:id/roles/:roleId")
  revokeRole(@Req() request: AuthRequest, @Param("id", uuid) id: string, @Param("roleId", uuid) roleId: string) {
    return this.admin.setRole(action(request), id, roleId, false);
  }

  @RequirePermissions("users.manage")
  @HttpCode(204)
  @Put("users/:id/activate")
  activate(@Req() request: AuthRequest, @Param("id", uuid) id: string) {
    return this.admin.setActive(action(request), id, true);
  }

  @RequirePermissions("users.manage")
  @HttpCode(204)
  @Put("users/:id/deactivate")
  deactivate(@Req() request: AuthRequest, @Param("id", uuid) id: string) {
    return this.admin.setActive(action(request), id, false);
  }
}
