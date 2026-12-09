import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export function buildTypeOrmConfig(config: ConfigService): TypeOrmModuleOptions {
  const isProd = config.get<string>('NODE_ENV') === 'production';
  const useSsl = config.get<string>('DB_SSL') === 'true';

  return {
    type: 'postgres',
    host: config.get<string>('DB_HOST', 'localhost'),
    port: Number(config.get<string>('DB_PORT', '5432')),
    username: config.get<string>('DB_USERNAME', 'yoga_dev'),
    password: config.get<string>('DB_PASSWORD', 'yoga_dev_password'),
    database: config.get<string>('DB_NAME', 'yoga_community'),
    ssl: useSsl ? { rejectUnauthorized: isProd } : false,
    autoLoadEntities: true,
    synchronize: false, // Always use TypeORM migrations
    logging: !isProd ? ['error', 'warn'] : ['error'],
  };
}
