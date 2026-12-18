import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuditLogsModule } from './audit-logs/audit-logs.module';
import { AuthModule } from './auth/auth.module';
import { BookingServicesModule } from './booking-services/booking-services.module';
import { BookingsModule } from './bookings/bookings.module';
import { BusinessesModule } from './businesses/businesses.module';
import { ClientsModule } from './clients/clients.module';
import { CommonModule } from './common/common.module';
import { ConfigModule } from './config/config.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DatabaseModule } from './database/database.module';
import { InvoicesModule } from './invoices/invoices.module';
import { MembershipsModule } from './memberships/memberships.module';
import { PaymentsModule } from './payments/payments.module';
import { ReceiptsModule } from './receipts/receipts.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { TravellersModule } from './travellers/travellers.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    CommonModule,
    AuditLogsModule,
    AuthModule,
    UsersModule,
    BusinessesModule,
    MembershipsModule,
    ClientsModule,
    BookingsModule,
    TravellersModule,
    BookingServicesModule,
    InvoicesModule,
    PaymentsModule,
    ReceiptsModule,
    DashboardModule,
    SubscriptionsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
