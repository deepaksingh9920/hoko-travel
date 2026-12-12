import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ALLOW_READ_ONLY_KEY } from '../decorators/roles.decorator';
import { AuthenticatedRequest } from '../interfaces/auth-context.interface';
import { SUBSCRIPTION_PLANS_CONFIG } from '../../subscriptions/subscription-plans.config';

const READ_ONLY_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const tenant = request.tenant;

    if (!tenant) {
      return true;
    }

    if (READ_ONLY_HTTP_METHODS.has(request.method.toUpperCase())) {
      return true;
    }

    const allowReadOnly = this.reflector.getAllAndOverride<boolean>(
      ALLOW_READ_ONLY_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (allowReadOnly) {
      return true;
    }

    if (
      !SUBSCRIPTION_PLANS_CONFIG.writeAllowedStatuses.has(
        tenant.subscriptionStatus,
      )
    ) {
      throw new ForbiddenException(
        `Business subscription is ${tenant.subscriptionStatus}. Write operations are disabled; read access remains available.`,
      );
    }

    return true;
  }
}
