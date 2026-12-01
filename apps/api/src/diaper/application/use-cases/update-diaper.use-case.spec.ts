import { UpdateDiaperUseCase } from './update-diaper.use-case';
import { DiaperStatus, EventType, Gender, PoopColor } from '@baby-tracker/shared-types';
import { InvalidDiaperConfigurationException } from '../../domain/errors/diaper.errors';
import { IDiaperEventRepository } from '../../domain/repositories/diaper-event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { DiaperEvent } from '../../domain/entities/diaper-event.entity';
import { Event } from '../../../events/domain/entities/event.entity';
import { Baby } from '../../../babies/domain/entities/baby.entity';

describe('UpdateDiaperUseCase', () => {
  const date = new Date();
  const baseEvent = new Event(
    'event-1',
    'baby-1',
    EventType.DIAPER,
    date,
    '',
    'user-1',
    date,
    date,
  );
  const existing = new DiaperEvent(
    'diaper-1',
    'event-1',
    DiaperStatus.POOP,
    false,
    false,
    date,
    date,
    PoopColor.BROWN,
    null,
    null,
    baseEvent,
  );
  const ownedBaby = new Baby(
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
  );

  it('clears poop details when changing to pee-only', async () => {
    const diaperRepo: jest.Mocked<IDiaperEventRepository> = {
      create: jest.fn(),
      findByEventId: jest.fn().mockResolvedValue(existing),
      findByBaby: jest.fn(),
      update: jest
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
            baseEvent,
          ),
        ),
      delete: jest.fn(),
    };
    const babyOwnership = {
      assertOwnership: jest.fn().mockResolvedValue(ownedBaby),
    } as unknown as jest.Mocked<BabyOwnershipService>;
    const useCase = new UpdateDiaperUseCase(diaperRepo, babyOwnership);
    await useCase.execute('baby-1', 'event-1', 'user-1', { status: DiaperStatus.PEE });
    expect(diaperRepo.update).toHaveBeenCalledWith(
      'event-1',
      expect.objectContaining({ status: DiaperStatus.PEE, poopColor: null, hasBlood: false }),
    );
  });

  it('rejects poop details for an effective pee-only status', async () => {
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
            baseEvent,
          ),
        ),
      findByBaby: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    const babyOwnership = {
      assertOwnership: jest.fn().mockResolvedValue(ownedBaby),
    } as unknown as jest.Mocked<BabyOwnershipService>;
    const useCase = new UpdateDiaperUseCase(diaperRepo, babyOwnership);
    await expect(
      useCase.execute('baby-1', 'event-1', 'user-1', { poopColor: PoopColor.BROWN }),
    ).rejects.toThrow(InvalidDiaperConfigurationException);
  });
});
