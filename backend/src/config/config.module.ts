import { Global, Module } from '@nestjs/common';
import { AppConfigService } from './app-config.service';
import { loadEnvFile } from './env.loader';

@Global()
@Module({
  providers: [
    {
      provide: AppConfigService,
      useFactory: (): AppConfigService => {
        loadEnvFile();
        return new AppConfigService();
      },
    },
  ],
  exports: [AppConfigService],
})
export class ConfigModule {}
