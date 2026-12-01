import { ListDiapersUseCase } from './list-diapers.use-case';
import { DiaperStatus, EventType, Gender } from '@baby-tracker/shared-types';
import { IDiaperEventRepository } from '../../domain/repositories/diaper-event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { DiaperEvent } from '../../domain/entities/diaper-event.entity';
import { Event } from '../../../events/domain/entities/event.entity';
import { Baby } from '../../../babies/domain/entities/baby.entity';

describe('ListDiapersUseCase', () => {
  it('scopes filters and records to the owned baby', async () => {
    const date = new Date();
    const diaperRepo: jest.Mocked<IDiaperEventRepository> = {
      create: jest.fn(),
      findByEventId: jest.fn(),
      findByBaby: jest
        .fn()
        .mockResolvedValue([
          new DiaperEvent(
            'diaper-1',
            'event-1',
            DiaperStatus.POOP,
            false,
            false,
            date,
            date,
            null,
            null,
            null,
            new Event('event-1', 'baby-1', EventType.DIAPER, date, '', 'user-1', date, date),
          ),
        ]),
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
    const useCase = new ListDiapersUseCase(diaperRepo, babyOwnership);
    await expect(
      useCase.execute('baby-1', 'user-1', { status: DiaperStatus.POOP }),
    ).resolves.toHaveLength(1);
    expect(diaperRepo.findByBaby).toHaveBeenCalledWith(
      'baby-1',
      expect.objectContaining({ status: DiaperStatus.POOP, limit: 50 }),
    );
  });
});
