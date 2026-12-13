import { Global, Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AUTH_TOKEN_VERIFIER } from './auth-provider.interface';
import { AuthService } from './auth.service';

@Global()
@Module({
  imports: [MailModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthGuard,
    {
      provide: AUTH_TOKEN_VERIFIER,
      useExisting: AuthService,
    },
  ],
  exports: [AuthService, AuthGuard, AUTH_TOKEN_VERIFIER],
})
export class AuthModule {}
