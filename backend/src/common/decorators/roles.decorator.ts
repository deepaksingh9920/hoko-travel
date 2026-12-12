import { SetMetadata } from '@nestjs/common';
import { MembershipRole } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: MembershipRole[]) =>
  SetMetadata(ROLES_KEY, roles);

export const ALLOW_READ_ONLY_KEY = 'allowReadOnly';
export const AllowReadOnly = () => SetMetadata(ALLOW_READ_ONLY_KEY, true);
