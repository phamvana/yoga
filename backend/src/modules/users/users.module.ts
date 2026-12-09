import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { UserSession } from '../auth/entities/user-session.entity';
import { UserProfile } from '../profiles/entities/user-profile.entity';
import { AuthProvider } from './entities/auth-provider.entity';
import { UserDevice } from './entities/user-device.entity';
import { User } from './entities/user.entity';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      UserProfile,
      UserDevice,
      UserSession,
      AuthProvider,
      AuditLog,
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
