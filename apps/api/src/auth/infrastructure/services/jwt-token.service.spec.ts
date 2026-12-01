import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtTokenService } from './jwt-token.service';

describe('JwtTokenService', () => {
  let service: JwtTokenService;
  let jwtServiceMock: {
    sign: jest.Mock;
    decode: jest.Mock;
    verifyAsync: jest.Mock;
  };
  let configValues: Record<string, string | undefined>;
  let configServiceMock: {
    get: jest.Mock;
  };

  beforeEach(async () => {
    configValues = {
      JWT_SECRET: 'access-secret',
      JWT_REFRESH_SECRET: 'refresh-secret',
      JWT_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
    };

    jwtServiceMock = {
      sign: jest.fn(),
      decode: jest.fn(),
      verifyAsync: jest.fn(),
    };

    configServiceMock = {
      get: jest.fn((key: string) => configValues[key]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtTokenService,
        { provide: JwtService, useValue: jwtServiceMock },
        { provide: ConfigService, useValue: configServiceMock },
      ],
    }).compile();

    service = module.get<JwtTokenService>(JwtTokenService);
  });

  describe('generateTokens', () => {
    it('should sign access token with JWT_SECRET and refresh token with JWT_REFRESH_SECRET', async () => {
      const expSeconds = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
      jwtServiceMock.sign
        .mockReturnValueOnce('signed-access-token')
        .mockReturnValueOnce('signed-refresh-token');
      jwtServiceMock.decode.mockReturnValue({ exp: expSeconds });

      const result = await service.generateTokens({
        userId: 'user-1',
        email: 'user@example.com',
      });

      expect(jwtServiceMock.sign).toHaveBeenNthCalledWith(
        1,
        { userId: 'user-1', email: 'user@example.com' },
        { secret: 'access-secret', expiresIn: '15m' },
      );
      expect(jwtServiceMock.sign).toHaveBeenNthCalledWith(
        2,
        { userId: 'user-1', email: 'user@example.com' },
        { secret: 'refresh-secret', expiresIn: '7d' },
      );
      expect(result).toEqual({
        accessToken: 'signed-access-token',
        refreshToken: 'signed-refresh-token',
        expiresAt: new Date(expSeconds * 1000),
      });
    });

    it('should throw and NOT fallback to JWT_SECRET when JWT_REFRESH_SECRET is missing', async () => {
      delete configValues.JWT_REFRESH_SECRET;

      await expect(
        service.generateTokens({ userId: 'user-1', email: 'user@example.com' }),
      ).rejects.toThrow('Missing required environment variable: JWT_REFRESH_SECRET');
      expect(jwtServiceMock.sign).not.toHaveBeenCalled();
    });

    it('should throw when JWT_SECRET is missing', async () => {
      delete configValues.JWT_SECRET;

      await expect(
        service.generateTokens({ userId: 'user-1', email: 'user@example.com' }),
      ).rejects.toThrow('Missing required environment variable: JWT_SECRET');
      expect(jwtServiceMock.sign).not.toHaveBeenCalled();
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify access token using JWT_SECRET', async () => {
      const payload = { userId: 'user-1', email: 'user@example.com' };
      jwtServiceMock.verifyAsync.mockResolvedValue(payload);

      const result = await service.verifyAccessToken('access-token');

      expect(jwtServiceMock.verifyAsync).toHaveBeenCalledWith('access-token', {
        secret: 'access-secret',
      });
      expect(result).toEqual(payload);
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify refresh token using JWT_REFRESH_SECRET', async () => {
      const payload = { userId: 'user-1', email: 'user@example.com' };
      jwtServiceMock.verifyAsync.mockResolvedValue(payload);

      const result = await service.verifyRefreshToken('refresh-token');

      expect(jwtServiceMock.verifyAsync).toHaveBeenCalledWith('refresh-token', {
        secret: 'refresh-secret',
      });
      expect(result).toEqual(payload);
    });

    it('should throw and NOT fallback to JWT_SECRET when JWT_REFRESH_SECRET is missing', async () => {
      delete configValues.JWT_REFRESH_SECRET;

      await expect(service.verifyRefreshToken('refresh-token')).rejects.toThrow(
        'Missing required environment variable: JWT_REFRESH_SECRET',
      );
      expect(jwtServiceMock.verifyAsync).not.toHaveBeenCalled();
    });
  });
});
