import { CreateDiaperUseCase } from './create-diaper.use-case';
import { DiaperStatus, EventType, Gender, PoopColor } from '@baby-tracker/shared-types';
import { InvalidDiaperConfigurationException } from '../../domain/errors/diaper.errors';
import { IDiaperEventRepository } from '../../domain/repositories/diaper-event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { Baby } from '../../../babies/domain/entities/baby.entity';
import { DiaperEvent } from '../../domain/entities/diaper-event.entity';
import { Event } from '../../../events/domain/entities/event.entity';

describe('CreateDiaperUseCase', () => {
  const baby = new Baby(
    'baby-1',
    'user-1',
    'Baby',
    null,
    Gender.OTHER,
    new Date('2026-01-01T00:00:00.000Z'),
    null,
    null,
    null,
    false,
    new Date('2026-01-01T00:00:00.000Z'),
    new Date('2026-01-01T00:00:00.000Z'),
  );
  let diaperRepo: jest.Mocked<IDiaperEventRepository>;
  let babyOwnership: jest.Mocked<BabyOwnershipService>;
  let useCase: CreateDiaperUseCase;

  beforeEach(() => {
    diaperRepo = {
      create: jest.fn(),
      findByEventId: jest.fn(),
      findByBaby: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    babyOwnership = {
      assertOwnership: jest.fn().mockResolvedValue(baby),
    } as unknown as jest.Mocked<BabyOwnershipService>;
    useCase = new CreateDiaperUseCase(diaperRepo, babyOwnership);
  });

  it('creates a poop event for the baby owner', async () => {
    const occurredAt = new Date('2026-07-27T10:00:00.000Z');
    diaperRepo.create.mockResolvedValue(
      new DiaperEvent(
        'diaper-1',
        'event-1',
        DiaperStatus.POOP,
        false,
        false,
        occurredAt,
        occurredAt,
        PoopColor.BROWN,
        null,
        null,
        new Event(
          'event-1',
          'baby-1',
          EventType.DIAPER,
          occurredAt,
          '',
          'user-1',
          occurredAt,
          occurredAt,
        ),
      ),
    );
    await expect(
      useCase.execute('baby-1', 'user-1', {
        status: DiaperStatus.POOP,
        occurredAt: occurredAt.toISOString(),
        poopColor: PoopColor.BROWN,
      }),
    ).resolves.toMatchObject({ eventId: 'event-1', poopColor: PoopColor.BROWN });
    expect(diaperRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({ babyId: 'baby-1', createdBy: 'user-1' }),
    );
  });

  it('rejects poop details for a pee-only event', async () => {
    await expect(
      useCase.execute('baby-1', 'user-1', {
        status: DiaperStatus.PEE,
        occurredAt: new Date().toISOString(),
        poopColor: PoopColor.YELLOW,
      }),
    ).rejects.toThrow(InvalidDiaperConfigurationException);
  });
});
