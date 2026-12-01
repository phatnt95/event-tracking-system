import { GetDiaperUseCase } from './get-diaper.use-case';
import { DiaperStatus, EventType, Gender } from '@baby-tracker/shared-types';
import { DiaperNotFoundException } from '../../domain/errors/diaper.errors';
import { IDiaperEventRepository } from '../../domain/repositories/diaper-event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { DiaperEvent } from '../../domain/entities/diaper-event.entity';
import { Event } from '../../../events/domain/entities/event.entity';
import { Baby } from '../../../babies/domain/entities/baby.entity';

describe('GetDiaperUseCase', () => {
  it('returns an owned diaper event', async () => {
    const date = new Date();
    const diaperRepo: jest.Mocked<IDiaperEventRepository> = {
      create: jest.fn(),
      findByEventId: jest
        .fn()
        .mockResolvedValue(
          new DiaperEvent(
            'diaper-1',
            'event-1',
            DiaperStatus.PEE,
            false,
            false,
            date,
            date,
            null,
            null,
            null,
            new Event('event-1', 'baby-1', EventType.DIAPER, date, '', 'user-1', date, date),
          ),
        ),
      findByBaby: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    const babyOwnership = {
      assertOwnership: jest
        .fn()
        .mockResolvedValue(
          new Baby(
            'baby-1',
            'user-1',
            'Baby',
            null,
            Gender.OTHER,
            date,
            null,
            null,
            null,
            false,
            date,
            date,
          ),
        ),
    } as unknown as jest.Mocked<BabyOwnershipService>;
    const useCase = new GetDiaperUseCase(diaperRepo, babyOwnership);
    await expect(useCase.execute('baby-1', 'event-1', 'user-1')).resolves.toMatchObject({
      eventId: 'event-1',
      status: DiaperStatus.PEE,
    });
  });

  it('does not reveal a diaper from another baby', async () => {
    const date = new Date();
    const diaperRepo: jest.Mocked<IDiaperEventRepository> = {
      create: jest.fn(),
      findByEventId: jest
        .fn()
        .mockResolvedValue(
          new DiaperEvent(
            'diaper-1',
            'event-1',
            DiaperStatus.PEE,
            false,
            false,
            date,
            date,
            null,
            null,
            null,
            new Event('event-1', 'baby-2', EventType.DIAPER, date, '', 'user-1', date, date),
          ),
        ),
      findByBaby: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    const babyOwnership = {
      assertOwnership: jest
        .fn()
        .mockResolvedValue(
          new Baby(
            'baby-1',
            'user-1',
            'Baby',
            null,
            Gender.OTHER,
            date,
            null,
            null,
            null,
            false,
            date,
            date,
          ),
        ),
    } as unknown as jest.Mocked<BabyOwnershipService>;
    const useCase = new GetDiaperUseCase(diaperRepo, babyOwnership);
    await expect(useCase.execute('baby-1', 'event-1', 'user-1')).rejects.toThrow(
      DiaperNotFoundException,
    );
  });
});
