import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const validConfig: Record<string, unknown> = {
    DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/baby_tracker?schema=public',
    JWT_SECRET: 'test-jwt-secret',
    JWT_REFRESH_SECRET: 'test-jwt-refresh-secret',
  };

  const omitKey = (obj: Record<string, unknown>, keyToOmit: string): Record<string, unknown> => {
    const copy = { ...obj };
    delete copy[keyToOmit];
    return copy;
  };

  it('should return config when all required variables are provided', () => {
    expect(validateEnv(validConfig)).toBe(validConfig);
  });

  it('should accept a valid positive integer PORT (string or number)', () => {
    expect(validateEnv({ ...validConfig, PORT: '3000' })).toEqual({
      ...validConfig,
      PORT: '3000',
    });
    expect(validateEnv({ ...validConfig, PORT: 4000 })).toEqual({
      ...validConfig,
      PORT: 4000,
    });
  });

  it('should allow empty PORT so default port is used', () => {
    expect(validateEnv({ ...validConfig, PORT: '' })).toEqual({
      ...validConfig,
      PORT: '',
    });
  });

  it('should throw when DATABASE_URL is missing or empty', () => {
    expect(() => validateEnv(omitKey(validConfig, 'DATABASE_URL'))).toThrow(
      'Missing required environment variable: DATABASE_URL',
    );
    expect(() => validateEnv({ ...validConfig, DATABASE_URL: '   ' })).toThrow(
      'Missing required environment variable: DATABASE_URL',
    );
  });

  it('should throw when JWT_SECRET is missing or empty', () => {
    expect(() => validateEnv(omitKey(validConfig, 'JWT_SECRET'))).toThrow(
      'Missing required environment variable: JWT_SECRET',
    );
    expect(() => validateEnv({ ...validConfig, JWT_SECRET: '' })).toThrow(
      'Missing required environment variable: JWT_SECRET',
    );
  });

  it('should throw when JWT_REFRESH_SECRET is missing or empty', () => {
    expect(() => validateEnv(omitKey(validConfig, 'JWT_REFRESH_SECRET'))).toThrow(
      'Missing required environment variable: JWT_REFRESH_SECRET',
    );
    expect(() => validateEnv({ ...validConfig, JWT_REFRESH_SECRET: '   ' })).toThrow(
      'Missing required environment variable: JWT_REFRESH_SECRET',
    );
  });

  it('should throw when PORT is not a positive integer', () => {
    expect(() => validateEnv({ ...validConfig, PORT: 'abc' })).toThrow(
      'Invalid environment variable: PORT must be a positive integer',
    );
    expect(() => validateEnv({ ...validConfig, PORT: '0' })).toThrow(
      'Invalid environment variable: PORT must be a positive integer',
    );
    expect(() => validateEnv({ ...validConfig, PORT: '-1' })).toThrow(
      'Invalid environment variable: PORT must be a positive integer',
    );
    expect(() => validateEnv({ ...validConfig, PORT: '3000.5' })).toThrow(
      'Invalid environment variable: PORT must be a positive integer',
    );
  });
});
