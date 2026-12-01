import { DeleteDiaperUseCase } from './delete-diaper.use-case';
import { IDiaperEventRepository } from '../../domain/repositories/diaper-event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { DiaperEvent } from '../../domain/entities/diaper-event.entity';
import { Event } from '../../../events/domain/entities/event.entity';
import { DiaperStatus, EventType, Gender } from '@baby-tracker/shared-types';
import { Baby } from '../../../babies/domain/entities/baby.entity';

describe('DeleteDiaperUseCase', () => {
  it('deletes the base event after ownership checks', async () => {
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
    const useCase = new DeleteDiaperUseCase(diaperRepo, babyOwnership);
    await useCase.execute('baby-1', 'event-1', 'user-1');
    expect(diaperRepo.delete).toHaveBeenCalledWith('event-1');
  });
});
