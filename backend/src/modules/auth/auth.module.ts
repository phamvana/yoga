import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { UserProfile } from '../profiles/entities/user-profile.entity';
import { AuthProvider } from '../users/entities/auth-provider.entity';
import { Role } from '../users/entities/role.entity';
import { UserRole } from '../users/entities/user-role.entity';
import { User } from '../users/entities/user.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UserSession } from './entities/user-session.entity';
import { OAuthVerifierService } from './oauth-verifier.service';

@Global()
@Module({
  imports: [
    JwtModule.register({}),
    TypeOrmModule.forFeature([
      User,
      AuthProvider,
      Role,
      UserRole,
      UserSession,
      UserProfile,
      AuditLog,
    ]),
  ],
  controllers: [AuthController],
  providers: [AuthService, OAuthVerifierService, JwtAuthGuard, RolesGuard],
  exports: [AuthService, JwtModule, JwtAuthGuard, RolesGuard, TypeOrmModule],
})
export class AuthModule {}
