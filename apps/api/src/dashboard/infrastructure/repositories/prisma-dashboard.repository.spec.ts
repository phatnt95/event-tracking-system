import { DashboardDiaperChangeStatus } from '@baby-tracker/shared-types';
import { PrismaService } from '../../../prisma/prisma.service';
import { PrismaDashboardRepository } from './prisma-dashboard.repository';

describe('PrismaDashboardRepository', () => {
  const from = new Date('2026-12-01T17:00:00.000Z');
  const to = new Date('2026-12-02T17:00:00.000Z');

  const prisma = {
    feedEvent: {
      aggregate: jest.fn(),
      findFirst: jest.fn(),
    },
    diaperEvent: {
      groupBy: jest.fn(),
      findFirst: jest.fn(),
    },
    growthEvent: {
      findFirst: jest.fn(),
    },
  };

  const repository = new PrismaDashboardRepository(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.feedEvent.aggregate
      .mockResolvedValueOnce({ _count: { _all: 0 } })
      .mockResolvedValueOnce({ _sum: { consumedVolume: null } })
      .mockResolvedValueOnce({ _sum: { leftDuration: null, rightDuration: null } });
    prisma.diaperEvent.groupBy.mockResolvedValue([]);
    prisma.feedEvent.findFirst.mockResolvedValue(null);
    prisma.diaperEvent.findFirst.mockResolvedValue(null);
    prisma.growthEvent.findFirst.mockResolvedValue(null);
  });

  it('queries latest growth event across all time without date range filter and maps lastGrowth', async () => {
    const occurredAt = new Date('2026-11-28T08:00:00.000Z');
    prisma.growthEvent.findFirst.mockResolvedValueOnce({
      weight: 7.4,
      height: 66.5,
      event: { occurredAt },
    });

    const summary = await repository.getDailySummary('baby-1', from, to);

    expect(prisma.growthEvent.findFirst).toHaveBeenCalledWith({
      where: {
        event: {
          babyId: 'baby-1',
        },
      },
      select: {
        weight: true,
        height: true,
        event: {
          select: {
            occurredAt: true,
          },
        },
      },
      orderBy: {
        event: {
          occurredAt: 'desc',
        },
      },
    });

    expect(summary).toMatchObject({
      diaperChangeStatus: DashboardDiaperChangeStatus.WARNING,
      lastGrowth: {
        occurredAt: '2026-11-28T08:00:00.000Z',
        weight: 7.4,
        height: 66.5,
      },
    });
  });

  it('preserves height as null when latest growth event has no height', async () => {
    const occurredAt = new Date('2026-11-28T08:00:00.000Z');
    prisma.growthEvent.findFirst.mockResolvedValueOnce({
      weight: 7.2,
      height: null,
      event: { occurredAt },
    });

    const summary = await repository.getDailySummary('baby-1', from, to);

    expect(summary.lastGrowth).toEqual({
      occurredAt: '2026-11-28T08:00:00.000Z',
      weight: 7.2,
      height: null,
    });
  });

  it('returns lastGrowth as null when baby has no growth events', async () => {
    const summary = await repository.getDailySummary('baby-1', from, to);

    expect(summary.lastGrowth).toBeNull();
  });
});
