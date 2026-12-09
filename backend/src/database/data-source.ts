import 'dotenv/config';
import { DataSource } from 'typeorm';

const isProd = process.env.NODE_ENV === 'production';
const useSsl = process.env.DB_SSL === 'true';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USERNAME ?? 'yoga_dev',
  password: process.env.DB_PASSWORD ?? 'yoga_dev_password',
  database: process.env.DB_NAME ?? 'yoga_community',
  ssl: useSsl ? { rejectUnauthorized: isProd } : false,
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
});

export default AppDataSource;
