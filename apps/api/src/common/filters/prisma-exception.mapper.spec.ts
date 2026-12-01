import { HttpStatus } from '@nestjs/common';
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientRustPanicError,
  PrismaClientUnknownRequestError,
  PrismaClientValidationError,
} from '@prisma/client/runtime/library';
import { mapDatabaseException } from './prisma-exception.mapper';

describe('mapDatabaseException', () => {
  describe('connection and pool exhaustion errors', () => {
    it('maps P2037 to 503 DB_TOO_MANY_CONNECTIONS', () => {
      const error = new PrismaClientKnownRequestError('Too many connections', {
        code: 'P2037',
        clientVersion: '6.3.0',
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_TOO_MANY_CONNECTIONS',
        message: 'Database is busy due to too many connections. Please try again in a moment.',
      });
    });

    it('maps raw Aiven/PostgreSQL "FATAL: sorry, too many clients already" error to 503 DB_TOO_MANY_CONNECTIONS', () => {
      const error = new Error('FATAL: sorry, too many clients already');

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_TOO_MANY_CONNECTIONS',
        message: 'Database is busy due to too many connections. Please try again in a moment.',
      });
    });

    it('maps "Too many database connections" in PrismaClientInitializationError to 503 DB_TOO_MANY_CONNECTIONS', () => {
      const error = new PrismaClientInitializationError(
        'Too many database connections opened',
        '6.3.0',
      );

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_TOO_MANY_CONNECTIONS',
        message: 'Database is busy due to too many connections. Please try again in a moment.',
      });
    });

    it.each(['P1000', 'P1001', 'P1003', 'P1011'])('maps %s to 503 DB_UNREACHABLE', (errorCode) => {
      const error = new PrismaClientInitializationError(
        `Can't reach database server at aiven.io:12345`,
        '6.3.0',
        errorCode,
      );

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_UNREACHABLE',
        message: 'Database service is currently unavailable. Please try again shortly.',
      });
    });

    it('maps PrismaClientInitializationError without errorCode to 503 DB_UNREACHABLE', () => {
      const error = new PrismaClientInitializationError(
        "Can't reach database server at pg-123.aivencloud.com:25060",
        '6.3.0',
      );

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_UNREACHABLE',
        message: 'Database service is currently unavailable. Please try again shortly.',
      });
    });

    it.each(['P1002', 'P1008', 'P2024'])('maps %s to 504 DB_TIMEOUT', (code) => {
      const error = new PrismaClientKnownRequestError('Timed out fetching a new connection', {
        code,
        clientVersion: '6.3.0',
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.GATEWAY_TIMEOUT,
        code: 'DB_TIMEOUT',
        message: 'Database request timed out. Please try again.',
      });
    });

    it('maps P1017 to 503 DB_CONNECTION_CLOSED', () => {
      const error = new PrismaClientKnownRequestError('Server has closed the connection.', {
        code: 'P1017',
        clientVersion: '6.3.0',
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_CONNECTION_CLOSED',
        message: 'Database connection was interrupted. Please try again.',
      });
    });
  });

  describe('data and query errors', () => {
    it('maps P2002 with email target array to 409 DB_UNIQUE_CONSTRAINT with email message', () => {
      const error = new PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '6.3.0',
        meta: { target: ['email'] },
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.CONFLICT,
        code: 'DB_UNIQUE_CONSTRAINT',
        message: 'An account with this email already exists.',
      });
    });

    it('maps P2002 with non-email target to 409 DB_UNIQUE_CONSTRAINT with generic message', () => {
      const error = new PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '6.3.0',
        meta: { target: ['slug'] },
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.CONFLICT,
        code: 'DB_UNIQUE_CONSTRAINT',
        message: 'This record already exists.',
      });
    });

    it('maps P2003 to 400 DB_FOREIGN_KEY_CONSTRAINT', () => {
      const error = new PrismaClientKnownRequestError('Foreign key constraint failed', {
        code: 'P2003',
        clientVersion: '6.3.0',
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.BAD_REQUEST,
        code: 'DB_FOREIGN_KEY_CONSTRAINT',
        message: 'Referenced record does not exist or cannot be modified.',
      });
    });

    it('maps P2025 to 404 DB_RECORD_NOT_FOUND', () => {
      const error = new PrismaClientKnownRequestError('Record to update not found', {
        code: 'P2025',
        clientVersion: '6.3.0',
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.NOT_FOUND,
        code: 'DB_RECORD_NOT_FOUND',
        message: 'The requested record was not found.',
      });
    });

    it('maps PrismaClientValidationError to 400 DB_VALIDATION_ERROR', () => {
      const error = new PrismaClientValidationError('Invalid argument', {
        clientVersion: '6.3.0',
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.BAD_REQUEST,
        code: 'DB_VALIDATION_ERROR',
        message: 'Invalid data format submitted.',
      });
    });

    it('maps other PrismaClientKnownRequestError codes to 503 DB_ERROR', () => {
      const error = new PrismaClientKnownRequestError('Some internal Prisma error', {
        code: 'P2010',
        clientVersion: '6.3.0',
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_ERROR',
        message: 'A database error occurred. Please try again later.',
      });
    });

    it('maps PrismaClientUnknownRequestError to 503 DB_ERROR', () => {
      const error = new PrismaClientUnknownRequestError('Unknown database error', {
        clientVersion: '6.3.0',
      });

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_ERROR',
        message: 'A database error occurred. Please try again later.',
      });
    });

    it('maps PrismaClientRustPanicError to 503 DB_ERROR', () => {
      const error = new PrismaClientRustPanicError('Rust engine panicked', '6.3.0');

      expect(mapDatabaseException(error)).toEqual({
        status: HttpStatus.SERVICE_UNAVAILABLE,
        code: 'DB_ERROR',
        message: 'A database error occurred. Please try again later.',
      });
    });
  });

  describe('non-database errors', () => {
    it('returns null for generic Error', () => {
      expect(mapDatabaseException(new Error('Unexpected failure'))).toBeNull();
    });

    it('returns null for primitives and null', () => {
      expect(mapDatabaseException(null)).toBeNull();
      expect(mapDatabaseException(undefined)).toBeNull();
      expect(mapDatabaseException('error string')).toBeNull();
    });
  });
});
