import {
  ArgumentsHost,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientValidationError,
} from '@prisma/client/runtime/library';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;
  let mockHost: ArgumentsHost;
  let loggerErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    filter = new AllExceptionsFilter();
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnValue({ json: mockJson });
    mockHost = {
      switchToHttp: () => ({
        getResponse: () => ({ status: mockStatus }),
        getRequest: () => ({ method: 'POST', url: '/api/auth/login' }),
      }),
    } as unknown as ArgumentsHost;

    loggerErrorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('maps "FATAL: sorry, too many clients already" to 503 DB_TOO_MANY_CONNECTIONS and logs raw error', () => {
    const error = new Error('FATAL: sorry, too many clients already');

    filter.catch(error, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          message: 'Database is busy due to too many connections. Please try again in a moment.',
          code: 'DB_TOO_MANY_CONNECTIONS',
          details: null,
        },
        meta: expect.objectContaining({
          path: '/api/auth/login',
        }),
      }),
    );
    expect(loggerErrorSpy).toHaveBeenCalledWith(
      '[POST] /api/auth/login - Error: FATAL: sorry, too many clients already',
      error.stack,
    );
  });

  it('maps P2037 to 503 DB_TOO_MANY_CONNECTIONS', () => {
    const error = new PrismaClientKnownRequestError('Too many connections', {
      code: 'P2037',
      clientVersion: '6.3.0',
    });

    filter.catch(error, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: 'DB_TOO_MANY_CONNECTIONS',
          message: 'Database is busy due to too many connections. Please try again in a moment.',
        }),
      }),
    );
  });

  it('maps P1001 without leaking connection string to client while logging original error', () => {
    const rawMsg =
      "Can't reach database server at postgres://avnadmin:secret@pg-123.aivencloud.com:25060/defaultdb";
    const error = new PrismaClientInitializationError(rawMsg, '6.3.0', 'P1001');

    filter.catch(error, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    const payload = mockJson.mock.calls[0][0];
    expect(payload.error.code).toBe('DB_UNREACHABLE');
    expect(payload.error.message).toBe(
      'Database service is currently unavailable. Please try again shortly.',
    );
    expect(JSON.stringify(payload)).not.toContain('aivencloud.com');
    expect(JSON.stringify(payload)).not.toContain('secret');
    expect(loggerErrorSpy).toHaveBeenCalledWith(
      `[POST] /api/auth/login - Error: ${rawMsg}`,
      error.stack,
    );
  });

  it('maps P2024 to 504 DB_TIMEOUT', () => {
    const error = new PrismaClientKnownRequestError('Timed out fetching a new connection', {
      code: 'P2024',
      clientVersion: '6.3.0',
    });

    filter.catch(error, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.GATEWAY_TIMEOUT);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          statusCode: HttpStatus.GATEWAY_TIMEOUT,
          code: 'DB_TIMEOUT',
          message: 'Database request timed out. Please try again.',
        }),
      }),
    );
  });

  it('maps P1017 to 503 DB_CONNECTION_CLOSED', () => {
    const error = new PrismaClientKnownRequestError('Server has closed the connection', {
      code: 'P1017',
      clientVersion: '6.3.0',
    });

    filter.catch(error, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: 'DB_CONNECTION_CLOSED',
        }),
      }),
    );
  });

  it('maps P2002, P2003, P2025, and PrismaClientValidationError to 409, 400, 404, 400', () => {
    const p2002 = new PrismaClientKnownRequestError('Unique constraint', {
      code: 'P2002',
      clientVersion: '6.3.0',
      meta: { target: ['email'] },
    });
    filter.catch(p2002, mockHost);
    expect(mockStatus).toHaveBeenLastCalledWith(HttpStatus.CONFLICT);

    const p2003 = new PrismaClientKnownRequestError('FK constraint', {
      code: 'P2003',
      clientVersion: '6.3.0',
    });
    filter.catch(p2003, mockHost);
    expect(mockStatus).toHaveBeenLastCalledWith(HttpStatus.BAD_REQUEST);

    const p2025 = new PrismaClientKnownRequestError('Not found', {
      code: 'P2025',
      clientVersion: '6.3.0',
    });
    filter.catch(p2025, mockHost);
    expect(mockStatus).toHaveBeenLastCalledWith(HttpStatus.NOT_FOUND);

    const validationErr = new PrismaClientValidationError('Invalid field', {
      clientVersion: '6.3.0',
    });
    filter.catch(validationErr, mockHost);
    expect(mockStatus).toHaveBeenLastCalledWith(HttpStatus.BAD_REQUEST);
  });

  it('preserves existing HttpException behavior for validation array errors', () => {
    const error = new BadRequestException(['email must be an email', 'password is required']);

    filter.catch(error, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: {
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'email must be an email, password is required',
          code: 'Bad Request',
          details: ['email must be an email', 'password is required'],
        },
      }),
    );
  });

  it('preserves existing HttpException behavior for string response', () => {
    const error = new HttpException('Forbidden resource', HttpStatus.FORBIDDEN);

    filter.catch(error, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.FORBIDDEN);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: {
          statusCode: HttpStatus.FORBIDDEN,
          message: 'Forbidden resource',
          code: 'FORBIDDEN',
          details: null,
        },
      }),
    );
  });

  it('handles generic non-database Error as 500', () => {
    const error = new TypeError('Cannot read properties of undefined');

    filter.catch(error, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Cannot read properties of undefined',
          code: 'TypeError',
          details: null,
        },
      }),
    );
  });
});
