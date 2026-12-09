import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RoleName } from '../enums/role.enum';

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  displayName: string;
  status: string;
  roles: RoleName[];
  sessionId: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthenticatedUser }>();
    return request.user;
  },
);
