import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { UpdateEventUseCase } from './update-event.use-case';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { EventType, Gender } from '@baby-tracker/shared-types';
import {
  BabyNotFoundException,
  ForbiddenBabyAccessException,
} from '../../../babies/domain/errors/baby.errors';
import { EventNotFoundException } from '../../domain/errors/event.errors';
import { Event } from '../../domain/entities/event.entity';
import { Baby } from '../../../babies/domain/entities/baby.entity';

describe('UpdateEventUseCase', () => {
  let useCase: UpdateEventUseCase;
  let eventRepo: jest.Mocked<IEventRepository>;
  let babyOwnership: jest.Mocked<Pick<BabyOwnershipService, 'assertOwnership'>>;

  const mockOwnerId = 'user-123';
  const mockBabyId = 'baby-456';
  const mockEventId = 'event-789';

  const mockBaby = new Baby(
    mockBabyId,
    mockOwnerId,
    'Baby John',
    'Johnny',
    Gender.MALE,
    new Date('2026-01-01'),
    3.5,
    50,
    'Healthy baby',
    false,
    new Date(),
    new Date(),
  );

  const mockExistingEvent = new Event(
    mockEventId,
    mockBabyId,
    EventType.FEED,
    new Date('2026-07-27T10:00:00.000Z'),
    'Old note',
    mockOwnerId,
    new Date('2026-07-27T10:00:00.000Z'),
    new Date('2026-07-27T10:00:00.000Z'),
  );

  const mockUpdatedEvent = new Event(
    mockEventId,
    mockBabyId,
    EventType.FEED,
    new Date('2026-07-27T10:30:00.000Z'),
    'Updated note',
    mockOwnerId,
    new Date('2026-07-27T10:00:00.000Z'),
    new Date('2026-07-27T10:30:00.000Z'),
  );

  beforeEach(async () => {
    const mockEventRepoProvider = {
      create: jest.fn(),
      update: jest.fn(),
      findById: jest.fn(),
      findByBaby: jest.fn(),
      delete: jest.fn(),
    };

    const mockBabyOwnershipProvider = {
      assertOwnership: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateEventUseCase,
        { provide: IEventRepository, useValue: mockEventRepoProvider },
        { provide: BabyOwnershipService, useValue: mockBabyOwnershipProvider },
      ],
    }).compile();

    useCase = module.get<UpdateEventUseCase>(UpdateEventUseCase);
    eventRepo = module.get(IEventRepository);
    babyOwnership = module.get(BabyOwnershipService);
  });

  it('should update event successfully', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    eventRepo.findById.mockResolvedValue(mockExistingEvent);
    eventRepo.update.mockResolvedValue(mockUpdatedEvent);

    const dto = {
      occurredAt: '2026-07-27T10:30:00.000Z',
      note: 'Updated note',
    };

    const result = await useCase.execute(mockBabyId, mockEventId, mockOwnerId, dto);

    expect(eventRepo.update).toHaveBeenCalledWith(mockEventId, {
      occurredAt: new Date('2026-07-27T10:30:00.000Z'),
      note: 'Updated note',
    });
    expect(result.note).toBe('Updated note');
    expect(result.occurredAt).toBe('2026-07-27T10:30:00.000Z');
  });

  it('should throw BabyNotFoundException when baby is missing', async () => {
    babyOwnership.assertOwnership.mockRejectedValue(new BabyNotFoundException(mockBabyId));

    await expect(useCase.execute(mockBabyId, mockEventId, mockOwnerId, {})).rejects.toThrow(
      BabyNotFoundException,
    );

    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenBabyAccessException when caller does not own baby', async () => {
    babyOwnership.assertOwnership.mockRejectedValue(new ForbiddenBabyAccessException());

    await expect(useCase.execute(mockBabyId, mockEventId, mockOwnerId, {})).rejects.toThrow(
      ForbiddenBabyAccessException,
    );

    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  it('should throw EventNotFoundException when event does not exist', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    eventRepo.findById.mockResolvedValue(null);

    await expect(useCase.execute(mockBabyId, mockEventId, mockOwnerId, {})).rejects.toThrow(
      EventNotFoundException,
    );

    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  it('should throw EventNotFoundException when event babyId mismatches requested babyId', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    eventRepo.findById.mockResolvedValue(
      new Event(
        mockEventId,
        'other-baby-id',
        EventType.FEED,
        new Date(),
        '',
        mockOwnerId,
        new Date(),
        new Date(),
      ),
    );

    await expect(useCase.execute(mockBabyId, mockEventId, mockOwnerId, {})).rejects.toThrow(
      EventNotFoundException,
    );

    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  it('should update GROWTH event weight and height', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const existingGrowth = new Event(
      mockEventId,
      mockBabyId,
      EventType.GROWTH,
      new Date('2026-07-27T10:00:00.000Z'),
      'Checkup',
      mockOwnerId,
      new Date('2026-07-27T10:00:00.000Z'),
      new Date('2026-07-27T10:00:00.000Z'),
      undefined,
      undefined,
      { weight: 6.2, height: 61.0 },
    );
    const updatedGrowth = new Event(
      mockEventId,
      mockBabyId,
      EventType.GROWTH,
      new Date('2026-07-27T10:00:00.000Z'),
      'Checkup',
      mockOwnerId,
      new Date('2026-07-27T10:00:00.000Z'),
      new Date('2026-07-27T10:30:00.000Z'),
      undefined,
      undefined,
      { weight: 6.5, height: 61.0 },
    );
    eventRepo.findById.mockResolvedValue(existingGrowth);
    eventRepo.update.mockResolvedValue(updatedGrowth);

    const result = await useCase.execute(mockBabyId, mockEventId, mockOwnerId, {
      weight: 6.5,
    });

    expect(eventRepo.update).toHaveBeenCalledWith(mockEventId, {
      occurredAt: undefined,
      note: undefined,
      growth: { weight: 6.5, height: 61.0 },
    });
    expect(result.growth).toEqual({ weight: 6.5, height: 61.0 });
  });

  it('should upsert GROWTH metrics on legacy GROWTH event without growth row', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const legacyGrowth = new Event(
      mockEventId,
      mockBabyId,
      EventType.GROWTH,
      new Date('2026-07-27T10:00:00.000Z'),
      'Legacy',
      mockOwnerId,
      new Date('2026-07-27T10:00:00.000Z'),
      new Date('2026-07-27T10:00:00.000Z'),
    );
    const updatedGrowth = new Event(
      mockEventId,
      mockBabyId,
      EventType.GROWTH,
      new Date('2026-07-27T10:00:00.000Z'),
      'Legacy',
      mockOwnerId,
      new Date('2026-07-27T10:00:00.000Z'),
      new Date('2026-07-27T10:30:00.000Z'),
      undefined,
      undefined,
      { weight: 7.0, height: null },
    );
    eventRepo.findById.mockResolvedValue(legacyGrowth);
    eventRepo.update.mockResolvedValue(updatedGrowth);

    const result = await useCase.execute(mockBabyId, mockEventId, mockOwnerId, {
      weight: 7.0,
    });

    expect(eventRepo.update).toHaveBeenCalledWith(mockEventId, {
      occurredAt: undefined,
      note: undefined,
      growth: { weight: 7.0, height: null },
    });
    expect(result.growth).toEqual({ weight: 7.0, height: null });
  });

  it('should throw BadRequestException when updating legacy GROWTH event without growth row and without weight', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const legacyGrowth = new Event(
      mockEventId,
      mockBabyId,
      EventType.GROWTH,
      new Date('2026-07-27T10:00:00.000Z'),
      'Legacy',
      mockOwnerId,
      new Date('2026-07-27T10:00:00.000Z'),
      new Date('2026-07-27T10:00:00.000Z'),
    );
    eventRepo.findById.mockResolvedValue(legacyGrowth);

    await expect(
      useCase.execute(mockBabyId, mockEventId, mockOwnerId, { height: 62.0 }),
    ).rejects.toThrow(new BadRequestException('weight is required for GROWTH events'));
    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when GROWTH update clears weight', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const existingGrowth = new Event(
      mockEventId,
      mockBabyId,
      EventType.GROWTH,
      new Date('2026-07-27T10:00:00.000Z'),
      'Checkup',
      mockOwnerId,
      new Date('2026-07-27T10:00:00.000Z'),
      new Date('2026-07-27T10:00:00.000Z'),
      undefined,
      undefined,
      { weight: 6.2, height: 61.0 },
    );
    eventRepo.findById.mockResolvedValue(existingGrowth);

    await expect(
      useCase.execute(mockBabyId, mockEventId, mockOwnerId, { weight: null }),
    ).rejects.toThrow(new BadRequestException('weight is required for GROWTH events'));
    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when updating non-GROWTH event with weight or height', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    eventRepo.findById.mockResolvedValue(mockExistingEvent);

    await expect(
      useCase.execute(mockBabyId, mockEventId, mockOwnerId, { height: 60 }),
    ).rejects.toThrow(BadRequestException);
    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  it('should update SLEEP event endTime', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const existingSleep = new Event(
      mockEventId,
      mockBabyId,
      EventType.SLEEP,
      new Date('2026-12-02T01:00:00.000Z'),
      'Nap',
      mockOwnerId,
      new Date('2026-12-02T02:35:00.000Z'),
      new Date('2026-12-02T02:35:00.000Z'),
      undefined,
      undefined,
      undefined,
      { endTime: new Date('2026-12-02T02:30:00.000Z') },
    );
    const updatedSleep = new Event(
      mockEventId,
      mockBabyId,
      EventType.SLEEP,
      new Date('2026-12-02T01:00:00.000Z'),
      'Nap',
      mockOwnerId,
      new Date('2026-12-02T02:35:00.000Z'),
      new Date('2026-12-02T03:20:00.000Z'),
      undefined,
      undefined,
      undefined,
      { endTime: new Date('2026-12-02T03:15:00.000Z') },
    );
    eventRepo.findById.mockResolvedValue(existingSleep);
    eventRepo.update.mockResolvedValue(updatedSleep);

    const result = await useCase.execute(mockBabyId, mockEventId, mockOwnerId, {
      endTime: '2026-12-02T03:15:00.000Z',
    });

    expect(eventRepo.update).toHaveBeenCalledWith(mockEventId, {
      occurredAt: undefined,
      note: undefined,
      sleep: { endTime: new Date('2026-12-02T03:15:00.000Z') },
    });
    expect(result.sleep).toEqual({ endTime: '2026-12-02T03:15:00.000Z' });
  });

  it('should update SLEEP event occurredAt while keeping existing endTime', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const existingSleep = new Event(
      mockEventId,
      mockBabyId,
      EventType.SLEEP,
      new Date('2026-12-02T01:00:00.000Z'),
      'Nap',
      mockOwnerId,
      new Date('2026-12-02T02:35:00.000Z'),
      new Date('2026-12-02T02:35:00.000Z'),
      undefined,
      undefined,
      undefined,
      { endTime: new Date('2026-12-02T02:30:00.000Z') },
    );
    const updatedSleep = new Event(
      mockEventId,
      mockBabyId,
      EventType.SLEEP,
      new Date('2026-12-02T01:15:00.000Z'),
      'Nap',
      mockOwnerId,
      new Date('2026-12-02T02:35:00.000Z'),
      new Date('2026-12-02T02:40:00.000Z'),
      undefined,
      undefined,
      undefined,
      { endTime: new Date('2026-12-02T02:30:00.000Z') },
    );
    eventRepo.findById.mockResolvedValue(existingSleep);
    eventRepo.update.mockResolvedValue(updatedSleep);

    const result = await useCase.execute(mockBabyId, mockEventId, mockOwnerId, {
      occurredAt: '2026-12-02T01:15:00.000Z',
    });

    expect(eventRepo.update).toHaveBeenCalledWith(mockEventId, {
      occurredAt: new Date('2026-12-02T01:15:00.000Z'),
      note: undefined,
    });
    expect(result.occurredAt).toBe('2026-12-02T01:15:00.000Z');
    expect(result.sleep).toEqual({ endTime: '2026-12-02T02:30:00.000Z' });
  });

  it('should throw BadRequestException when updating SLEEP event makes endTime <= occurredAt', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const existingSleep = new Event(
      mockEventId,
      mockBabyId,
      EventType.SLEEP,
      new Date('2026-12-02T01:00:00.000Z'),
      'Nap',
      mockOwnerId,
      new Date('2026-12-02T02:35:00.000Z'),
      new Date('2026-12-02T02:35:00.000Z'),
      undefined,
      undefined,
      undefined,
      { endTime: new Date('2026-12-02T02:30:00.000Z') },
    );
    eventRepo.findById.mockResolvedValue(existingSleep);

    await expect(
      useCase.execute(mockBabyId, mockEventId, mockOwnerId, {
        endTime: '2026-12-02T01:00:00.000Z',
      }),
    ).rejects.toThrow(new BadRequestException('endTime must be after occurredAt'));

    await expect(
      useCase.execute(mockBabyId, mockEventId, mockOwnerId, {
        occurredAt: '2026-12-02T03:00:00.000Z',
      }),
    ).rejects.toThrow(new BadRequestException('endTime must be after occurredAt'));
    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when updating legacy SLEEP event without sleep row and without endTime', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const legacySleep = new Event(
      mockEventId,
      mockBabyId,
      EventType.SLEEP,
      new Date('2026-12-02T01:00:00.000Z'),
      'Legacy nap',
      mockOwnerId,
      new Date('2026-12-02T01:00:00.000Z'),
      new Date('2026-12-02T01:00:00.000Z'),
    );
    eventRepo.findById.mockResolvedValue(legacySleep);

    await expect(
      useCase.execute(mockBabyId, mockEventId, mockOwnerId, {
        occurredAt: '2026-12-02T01:15:00.000Z',
      }),
    ).rejects.toThrow(new BadRequestException('endTime is required for SLEEP events'));
    expect(eventRepo.update).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when updating non-SLEEP event with endTime', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    eventRepo.findById.mockResolvedValue(mockExistingEvent);

    await expect(
      useCase.execute(mockBabyId, mockEventId, mockOwnerId, {
        endTime: '2026-12-02T02:30:00.000Z',
      }),
    ).rejects.toThrow(new BadRequestException('endTime is only supported for SLEEP events'));
    expect(eventRepo.update).not.toHaveBeenCalled();
  });
});
