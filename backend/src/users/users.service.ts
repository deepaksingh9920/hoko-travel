import { Injectable, NotFoundException } from '@nestjs/common';
import {
  optionalPhone,
  requireObject,
  requireString,
} from '../common/utils/validation.util';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async updateProfile(userId: string, rawBody: unknown) {
    const body = requireObject(rawBody);
    const data: { name?: string; phone?: string | null } = {};

    if (body.name !== undefined) {
      data.name = requireString(body.name, 'name', {
        minLength: 2,
        maxLength: 120,
      });
    }
    if (body.phone !== undefined) {
      data.phone = optionalPhone(body.phone);
    }

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
