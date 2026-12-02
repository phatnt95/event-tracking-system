import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { CreateEventUseCase } from './create-event.use-case';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { EventType, Gender } from '@baby-tracker/shared-types';
import {
  BabyNotFoundException,
  ForbiddenBabyAccessException,
} from '../../../babies/domain/errors/baby.errors';
import { Event } from '../../domain/entities/event.entity';
import { Baby } from '../../../babies/domain/entities/baby.entity';

describe('CreateEventUseCase', () => {
  let useCase: CreateEventUseCase;
  let eventRepo: jest.Mocked<IEventRepository>;
  let babyOwnership: jest.Mocked<Pick<BabyOwnershipService, 'assertOwnership'>>;

  const mockOwnerId = 'user-123';
  const mockBabyId = 'baby-456';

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

  const mockCreatedEvent = new Event(
    'event-789',
    mockBabyId,
    EventType.FEED,
    new Date('2026-07-27T10:00:00.000Z'),
    'Morning feed',
    mockOwnerId,
    new Date('2026-07-27T10:00:05.000Z'),
    new Date('2026-07-27T10:00:05.000Z'),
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
        CreateEventUseCase,
        { provide: IEventRepository, useValue: mockEventRepoProvider },
        { provide: BabyOwnershipService, useValue: mockBabyOwnershipProvider },
      ],
    }).compile();

    useCase = module.get<CreateEventUseCase>(CreateEventUseCase);
    eventRepo = module.get(IEventRepository);
    babyOwnership = module.get(BabyOwnershipService);
  });

  it('should successfully create an event when baby exists and caller is owner', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    eventRepo.create.mockResolvedValue(mockCreatedEvent);

    const dto = {
      type: EventType.FEED,
      occurredAt: '2026-07-27T10:00:00.000Z',
      note: 'Morning feed',
    };

    const result = await useCase.execute(mockBabyId, mockOwnerId, dto);

    expect(babyOwnership.assertOwnership).toHaveBeenCalledWith(mockBabyId, mockOwnerId);
    expect(eventRepo.create).toHaveBeenCalledWith({
      babyId: mockBabyId,
      type: EventType.FEED,
      occurredAt: new Date('2026-07-27T10:00:00.000Z'),
      note: 'Morning feed',
      createdBy: mockOwnerId,
    });
    expect(result).toEqual({
      id: 'event-789',
      babyId: mockBabyId,
      type: EventType.FEED,
      occurredAt: '2026-07-27T10:00:00.000Z',
      note: 'Morning feed',
      createdBy: mockOwnerId,
      createdAt: '2026-07-27T10:00:05.000Z',
      updatedAt: '2026-07-27T10:00:05.000Z',
    });
  });

  it('should throw BabyNotFoundException when baby is not found', async () => {
    babyOwnership.assertOwnership.mockRejectedValue(new BabyNotFoundException(mockBabyId));

    const dto = {
      type: EventType.FEED,
      occurredAt: '2026-07-27T10:00:00.000Z',
    };

    await expect(useCase.execute(mockBabyId, mockOwnerId, dto)).rejects.toThrow(
      BabyNotFoundException,
    );
    expect(eventRepo.create).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenBabyAccessException when caller is not baby owner', async () => {
    babyOwnership.assertOwnership.mockRejectedValue(new ForbiddenBabyAccessException());

    const dto = {
      type: EventType.FEED,
      occurredAt: '2026-07-27T10:00:00.000Z',
    };

    await expect(useCase.execute(mockBabyId, mockOwnerId, dto)).rejects.toThrow(
      ForbiddenBabyAccessException,
    );
    expect(eventRepo.create).not.toHaveBeenCalled();
  });

  it('should create GROWTH event with weight and height', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const growthEvent = new Event(
      'event-growth-1',
      mockBabyId,
      EventType.GROWTH,
      new Date('2026-07-27T10:00:00.000Z'),
      'Monthly checkup',
      mockOwnerId,
      new Date('2026-07-27T10:00:05.000Z'),
      new Date('2026-07-27T10:00:05.000Z'),
      undefined,
      undefined,
      { weight: 6.5, height: 62.5 },
    );
    eventRepo.create.mockResolvedValue(growthEvent);

    const dto = {
      type: EventType.GROWTH,
      occurredAt: '2026-07-27T10:00:00.000Z',
      note: 'Monthly checkup',
      weight: 6.5,
      height: 62.5,
    };

    const result = await useCase.execute(mockBabyId, mockOwnerId, dto);

    expect(eventRepo.create).toHaveBeenCalledWith({
      babyId: mockBabyId,
      type: EventType.GROWTH,
      occurredAt: new Date('2026-07-27T10:00:00.000Z'),
      note: 'Monthly checkup',
      createdBy: mockOwnerId,
      growth: { weight: 6.5, height: 62.5 },
    });
    expect(result.growth).toEqual({ weight: 6.5, height: 62.5 });
  });

  it('should create GROWTH event when only weight is provided', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const growthEvent = new Event(
      'event-growth-2',
      mockBabyId,
      EventType.GROWTH,
      new Date('2026-07-27T10:00:00.000Z'),
      '',
      mockOwnerId,
      new Date('2026-07-27T10:00:05.000Z'),
      new Date('2026-07-27T10:00:05.000Z'),
      undefined,
      undefined,
      { weight: 6.8, height: null },
    );
    eventRepo.create.mockResolvedValue(growthEvent);

    const result = await useCase.execute(mockBabyId, mockOwnerId, {
      type: EventType.GROWTH,
      occurredAt: '2026-07-27T10:00:00.000Z',
      weight: 6.8,
    });

    expect(eventRepo.create).toHaveBeenCalledWith({
      babyId: mockBabyId,
      type: EventType.GROWTH,
      occurredAt: new Date('2026-07-27T10:00:00.000Z'),
      note: '',
      createdBy: mockOwnerId,
      growth: { weight: 6.8, height: null },
    });
    expect(result.growth).toEqual({ weight: 6.8, height: null });
  });

  it('should throw BadRequestException when GROWTH event is missing weight', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);

    await expect(
      useCase.execute(mockBabyId, mockOwnerId, {
        type: EventType.GROWTH,
        occurredAt: '2026-07-27T10:00:00.000Z',
        height: 62.5,
      }),
    ).rejects.toThrow(new BadRequestException('weight is required for GROWTH events'));
    expect(eventRepo.create).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when weight or height is provided for non-GROWTH event', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);

    await expect(
      useCase.execute(mockBabyId, mockOwnerId, {
        type: EventType.SLEEP,
        occurredAt: '2026-07-27T10:00:00.000Z',
        weight: 6.5,
      }),
    ).rejects.toThrow(BadRequestException);
    expect(eventRepo.create).not.toHaveBeenCalled();
  });

  it('should create SLEEP event with endTime', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const sleepEvent = new Event(
      'event-sleep-1',
      mockBabyId,
      EventType.SLEEP,
      new Date('2026-12-02T01:00:00.000Z'),
      'Morning nap',
      mockOwnerId,
      new Date('2026-12-02T02:35:00.000Z'),
      new Date('2026-12-02T02:35:00.000Z'),
      undefined,
      undefined,
      undefined,
      { endTime: new Date('2026-12-02T02:30:00.000Z') },
    );
    eventRepo.create.mockResolvedValue(sleepEvent);

    const result = await useCase.execute(mockBabyId, mockOwnerId, {
      type: EventType.SLEEP,
      occurredAt: '2026-12-02T01:00:00.000Z',
      endTime: '2026-12-02T02:30:00.000Z',
      note: 'Morning nap',
    });

    expect(eventRepo.create).toHaveBeenCalledWith({
      babyId: mockBabyId,
      type: EventType.SLEEP,
      occurredAt: new Date('2026-12-02T01:00:00.000Z'),
      note: 'Morning nap',
      createdBy: mockOwnerId,
      sleep: { endTime: new Date('2026-12-02T02:30:00.000Z') },
    });
    expect(result.sleep).toEqual({ endTime: '2026-12-02T02:30:00.000Z' });
  });

  it('should throw BadRequestException when SLEEP event is missing endTime', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);

    await expect(
      useCase.execute(mockBabyId, mockOwnerId, {
        type: EventType.SLEEP,
        occurredAt: '2026-12-02T01:00:00.000Z',
      }),
    ).rejects.toThrow(new BadRequestException('endTime is required for SLEEP events'));
    expect(eventRepo.create).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when SLEEP event has endTime <= occurredAt', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);

    await expect(
      useCase.execute(mockBabyId, mockOwnerId, {
        type: EventType.SLEEP,
        occurredAt: '2026-12-02T02:00:00.000Z',
        endTime: '2026-12-02T02:00:00.000Z',
      }),
    ).rejects.toThrow(new BadRequestException('endTime must be after occurredAt'));

    await expect(
      useCase.execute(mockBabyId, mockOwnerId, {
        type: EventType.SLEEP,
        occurredAt: '2026-12-02T02:00:00.000Z',
        endTime: '2026-12-02T01:30:00.000Z',
      }),
    ).rejects.toThrow(new BadRequestException('endTime must be after occurredAt'));
    expect(eventRepo.create).not.toHaveBeenCalled();
  });

  it('should throw BadRequestException when endTime is provided for non-SLEEP event', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);

    await expect(
      useCase.execute(mockBabyId, mockOwnerId, {
        type: EventType.MEDICINE,
        occurredAt: '2026-12-02T01:00:00.000Z',
        endTime: '2026-12-02T02:00:00.000Z',
      }),
    ).rejects.toThrow(new BadRequestException('endTime is only supported for SLEEP events'));

    await expect(
      useCase.execute(mockBabyId, mockOwnerId, {
        type: EventType.GROWTH,
        occurredAt: '2026-12-02T01:00:00.000Z',
        weight: 6.5,
        endTime: '2026-12-02T02:00:00.000Z',
      }),
    ).rejects.toThrow(new BadRequestException('endTime is only supported for SLEEP events'));
    expect(eventRepo.create).not.toHaveBeenCalled();
  });
});
