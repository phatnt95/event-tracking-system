import { Test, TestingModule } from '@nestjs/testing';
import { ServiceUnavailableException } from '@nestjs/common';
import { AppController } from './app.controller';
import { PrismaService } from './prisma/prisma.service';

describe('AppController', () => {
  let controller: AppController;
  let prismaMock: {
    $queryRaw: jest.Mock;
  };

  beforeEach(async () => {
    prismaMock = {
      $queryRaw: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: PrismaService, useValue: prismaMock }],
    }).compile();

    controller = module.get<AppController>(AppController);
  });

  describe('getHealth', () => {
    it('should return status UP when database query succeeds', async () => {
      prismaMock.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);

      const result = await controller.getHealth();

      expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        status: 'UP',
        services: {
          api: 'UP',
          database: 'UP',
        },
      });
    });

    it('should throw ServiceUnavailableException (HTTP 503) when database query fails', async () => {
      prismaMock.$queryRaw.mockRejectedValue(new Error('Connection refused'));

      await expect(controller.getHealth()).rejects.toThrow(ServiceUnavailableException);
    });
  });
});
