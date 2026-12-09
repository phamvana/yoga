import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
import { OAuthProviderType } from '../users/entities/auth-provider.entity';

export interface VerifiedOAuthIdentity {
  provider: OAuthProviderType;
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string;
  avatarUrl: string | null;
}

interface FacebookDebugResponse {
  data?: {
    app_id?: string;
    is_valid?: boolean;
    user_id?: string;
    expires_at?: number;
  };
}

interface FacebookMeResponse {
  id?: string;
  name?: string;
  email?: string;
  picture?: {
    data?: {
      url?: string;
    };
  };
}

@Injectable()
export class OAuthVerifierService {
  private readonly logger = new Logger(OAuthVerifierService.name);
  private readonly googleClient = new OAuth2Client();

  constructor(private readonly configService: ConfigService) {}

  async verifyGoogleIdToken(idToken: string): Promise<VerifiedOAuthIdentity> {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID')?.trim();
    if (!clientId) {
      this.logger.warn('GOOGLE_CLIENT_ID is not configured');
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Xác thực Google chưa được cấu hình trên máy chủ',
      });
    }

    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: clientId,
      });
      const payload = ticket.getPayload();

      if (
        !payload ||
        !payload.sub ||
        (payload.iss !== 'accounts.google.com' &&
          payload.iss !== 'https://accounts.google.com')
      ) {
        throw new Error('Invalid Google token payload');
      }

      return {
        provider: 'GOOGLE',
        providerUserId: payload.sub,
        email: payload.email ?? null,
        emailVerified: Boolean(payload.email_verified),
        displayName: payload.name?.trim() || 'Người tập Yoga',
        avatarUrl: payload.picture ?? null,
      };
    } catch {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Token Google không hợp lệ hoặc đã hết hạn',
      });
    }
  }

  async verifyFacebookAccessToken(accessToken: string): Promise<VerifiedOAuthIdentity> {
    const appId = this.configService.get<string>('FACEBOOK_APP_ID')?.trim();
    const appSecret = this.configService.get<string>('FACEBOOK_APP_SECRET')?.trim();

    if (!appId || !appSecret) {
      this.logger.warn('FACEBOOK_APP_ID / FACEBOOK_APP_SECRET are not configured');
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Xác thực Facebook chưa được cấu hình trên máy chủ',
      });
    }

    try {
      const appAccessToken = `${appId}|${appSecret}`;
      const debugUrl = new URL('https://graph.facebook.com/debug_token');
      debugUrl.searchParams.set('input_token', accessToken);
      debugUrl.searchParams.set('access_token', appAccessToken);

      const debugRes = await fetch(debugUrl.toString());
      if (!debugRes.ok) {
        throw new Error('Facebook debug_token request failed');
      }
      const debugJson = (await debugRes.json()) as FacebookDebugResponse;
      const data = debugJson.data;
      const nowSec = Math.floor(Date.now() / 1000);

      if (
        !data ||
        !data.is_valid ||
        data.app_id !== appId ||
        !data.user_id ||
        (typeof data.expires_at === 'number' && data.expires_at > 0 && data.expires_at <= nowSec)
      ) {
        throw new Error('Invalid Facebook token');
      }

      const meUrl = new URL('https://graph.facebook.com/me');
      meUrl.searchParams.set('fields', 'id,name,email,picture.type(large)');
      meUrl.searchParams.set('access_token', accessToken);

      const meRes = await fetch(meUrl.toString());
      if (!meRes.ok) {
        throw new Error('Facebook profile fetch failed');
      }
      const meJson = (await meRes.json()) as FacebookMeResponse;

      if (!meJson.id || meJson.id !== data.user_id) {
        throw new Error('Facebook user ID mismatch');
      }

      return {
        provider: 'FACEBOOK',
        providerUserId: data.user_id,
        email: meJson.email ?? null,
        // Facebook does not guarantee email verification status via /me; never auto-merge on email
        emailVerified: false,
        displayName: meJson.name?.trim() || 'Người tập Yoga',
        avatarUrl: meJson.picture?.data?.url ?? null,
      };
    } catch {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Token Facebook không hợp lệ hoặc đã hết hạn',
      });
    }
  }
}
