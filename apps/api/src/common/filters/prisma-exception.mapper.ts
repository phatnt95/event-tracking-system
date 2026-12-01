import { HttpStatus } from '@nestjs/common';

export interface MappedDatabaseError {
  status: number;
  code: string;
  message: string;
}

const PRISMA_ERROR_NAMES = new Set([
  'PrismaClientKnownRequestError',
  'PrismaClientInitializationError',
  'PrismaClientUnknownRequestError',
  'PrismaClientValidationError',
  'PrismaClientRustPanicError',
]);

const TOO_MANY_CONNECTIONS_PATTERN = /too many clients|too many database connections/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getStringProp(obj: Record<string, unknown>, key: string): string | undefined {
  const val = obj[key];
  return typeof val === 'string' ? val : undefined;
}

function isEmailTarget(meta: unknown): boolean {
  if (!isRecord(meta)) {
    return false;
  }

  const { target } = meta;
  if (Array.isArray(target)) {
    return target.some((item) => typeof item === 'string' && item.toLowerCase().includes('email'));
  }

  if (typeof target === 'string') {
    return target.toLowerCase().includes('email');
  }

  return false;
}

/**
 * Maps Prisma and PostgreSQL/Aiven database errors to safe, user-friendly HTTP responses.
 * Returns `null` when the exception is not a recognized database/Prisma error.
 */
export function mapDatabaseException(exception: unknown): MappedDatabaseError | null {
  if (!isRecord(exception)) {
    return null;
  }

  const name = getStringProp(exception, 'name');
  const message = getStringProp(exception, 'message') ?? '';
  const code = getStringProp(exception, 'code') ?? getStringProp(exception, 'errorCode');

  if (code === 'P2037' || TOO_MANY_CONNECTIONS_PATTERN.test(message)) {
    return {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      code: 'DB_TOO_MANY_CONNECTIONS',
      message: 'Database is busy due to too many connections. Please try again in a moment.',
    };
  }

  if (!name || !PRISMA_ERROR_NAMES.has(name)) {
    return null;
  }

  switch (code) {
    case 'P1000':
    case 'P1001':
    case 'P1003':
    case 'P1011':
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_UNREACHABLE',
        message: 'Database service is currently unavailable. Please try again shortly.',
      };
    case 'P1002':
    case 'P1008':
    case 'P2024':
      return {
        status: HttpStatus.GATEWAY_TIMEOUT,
        code: 'DB_TIMEOUT',
        message: 'Database request timed out. Please try again.',
      };
    case 'P1017':
      return {
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_CONNECTION_CLOSED',
        message: 'Database connection was interrupted. Please try again.',
      };
    case 'P2002':
      return {
        status: HttpStatus.CONFLICT,
        code: 'DB_UNIQUE_CONSTRAINT',
        message: isEmailTarget(exception.meta)
          ? 'An account with this email already exists.'
          : 'This record already exists.',
      };
    case 'P2003':
      return {
        status: HttpStatus.BAD_REQUEST,
        code: 'DB_FOREIGN_KEY_CONSTRAINT',
        message: 'Referenced record does not exist or cannot be modified.',
      };
    case 'P2025':
      return {
        status: HttpStatus.NOT_FOUND,
        code: 'DB_RECORD_NOT_FOUND',
        message: 'The requested record was not found.',
      };
    default:
      break;
  }

  if (name === 'PrismaClientInitializationError') {
    return {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      code: 'DB_UNREACHABLE',
      message: 'Database service is currently unavailable. Please try again shortly.',
    };
  }

  if (name === 'PrismaClientValidationError') {
    return {
      status: HttpStatus.BAD_REQUEST,
      code: 'DB_VALIDATION_ERROR',
      message: 'Invalid data format submitted.',
    };
  }

  return {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    code: 'DB_ERROR',
    message: 'A database error occurred. Please try again later.',
  };
}
