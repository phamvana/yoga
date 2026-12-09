import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../decorators/current-user.decorator';
import { RoleName } from '../enums/role.enum';
import { User } from '../../modules/users/entities/user.entity';

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();

    const token = this.extractBearerToken(request);
    if (!token) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Vui lòng đăng nhập để tiếp tục',
      });
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      });
    } catch {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn',
      });
    }

    if (!payload.sub || !payload.sid) {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Token không hợp lệ',
      });
    }

    const user = await this.userRepository.findOne({
      where: { id: payload.sub },
      relations: { userRoles: { role: true } },
    });

    if (!user || user.deletedAt !== null || user.status === 'DELETED' || user.status === 'PENDING_DELETION') {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Tài khoản không tồn tại hoặc đã bị vô hiệu hóa',
      });
    }

    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException({
        code: 'ACCOUNT_SUSPENDED',
        message: 'Tài khoản của bạn đang bị tạm khóa',
      });
    }

    const roles: RoleName[] = (user.userRoles ?? [])
      .map((ur) => ur.role?.name)
      .filter((name): name is RoleName => Boolean(name));

    request.user = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      status: user.status,
      roles,
      sessionId: payload.sid,
    };

    return true;
  }

  private extractBearerToken(request: Request): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    const token = authHeader.slice(7).trim();
    return token.length > 0 ? token : null;
  }
}
