const REQUIRED_ENV_VARS = ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET'] as const;

export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  for (const key of REQUIRED_ENV_VARS) {
    const value = config[key];
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  const rawPort = config.PORT;
  if (rawPort !== undefined && rawPort !== null && String(rawPort).trim() !== '') {
    const port = typeof rawPort === 'number' ? rawPort : Number(String(rawPort).trim());
    if (!Number.isInteger(port) || port <= 0) {
      throw new Error('Invalid environment variable: PORT must be a positive integer');
    }
  }

  return config;
}
