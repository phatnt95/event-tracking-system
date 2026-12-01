/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ITokenService } from '../../application/interfaces/token-service.interface';

@Injectable()
export class JwtTokenService implements ITokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private getRequiredSecret(key: 'JWT_SECRET' | 'JWT_REFRESH_SECRET'): string {
    const secret = this.configService.get<string>(key);
    if (!secret || secret.trim().length === 0) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return secret;
  }

  async generateTokens(payload: { userId: string; email: string }): Promise<{
    accessToken: string;
    refreshToken: string;
    expiresAt: Date;
  }> {
    const accessTokenSecret = this.getRequiredSecret('JWT_SECRET');
    const refreshTokenSecret = this.getRequiredSecret('JWT_REFRESH_SECRET');

    const accessToken = this.jwtService.sign(payload, {
      secret: accessTokenSecret,
      expiresIn: (this.configService.get<string>('JWT_EXPIRES_IN') as any) || '15m',
    });

    const refreshExpiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d';

    const refreshToken = this.jwtService.sign(payload, {
      secret: refreshTokenSecret,
      expiresIn: refreshExpiresIn as any,
    });

    // Extract exact expiration date from signed token payload
    const decoded = this.jwtService.decode(refreshToken) as any;
    const expiresAt = new Date((decoded?.exp || Date.now() / 1000 + 7 * 24 * 3600) * 1000);

    return {
      accessToken,
      refreshToken,
      expiresAt,
    };
  }

  async verifyAccessToken(token: string): Promise<{ userId: string; email: string }> {
    const accessTokenSecret = this.getRequiredSecret('JWT_SECRET');
    return this.jwtService.verifyAsync(token, {
      secret: accessTokenSecret,
    });
  }

  async verifyRefreshToken(token: string): Promise<{ userId: string; email: string }> {
    const refreshTokenSecret = this.getRequiredSecret('JWT_REFRESH_SECRET');

    return this.jwtService.verifyAsync(token, {
      secret: refreshTokenSecret,
    });
  }
}
