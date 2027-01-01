import { Body, Controller, Get, NotFoundException, Patch, Req } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { type AuthRequest, CustomerOnly } from "../auth/access";
import { CustomerProfileDto } from "../auth/auth.dto";
import { PrismaService } from "../database/prisma.service";

const profile = {
  id: true, phone: true, locale: true, user: { select: { email: true, displayName: true } },
} as const;

@ApiTags("Customer profile")
@CustomerOnly()
@Controller("customer/profile")
export class CustomerController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async get(@Req() request: AuthRequest) {
    const customer = await this.prisma.customer.findUnique({ where: { userId: request.principal.id }, select: profile });
    if (!customer) throw new NotFoundException();
    return customer;
  }

  @Patch()
  update(@Req() request: AuthRequest, @Body() input: CustomerProfileDto) {
    return this.prisma.customer.update({
      where: { userId: request.principal.id },
      data: {
        phone: input.phone, locale: input.locale,
        user: input.displayName === undefined ? undefined : { update: { displayName: input.displayName } },
      },
      select: profile,
    });
  }
}
