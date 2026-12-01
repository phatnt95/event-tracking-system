import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PrismaService } from './prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Check API and Database health status' })
  async getHealth() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: 'Database is unavailable',
        error: 'SERVICE_UNAVAILABLE',
        status: 'DOWN',
        services: {
          api: 'UP',
          database: 'DOWN',
        },
      });
    }

    return {
      status: 'UP',
      services: {
        api: 'UP',
        database: 'UP',
      },
    };
  }
}
