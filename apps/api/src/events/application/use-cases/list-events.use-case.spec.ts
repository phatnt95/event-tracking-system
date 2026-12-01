import { Test, TestingModule } from '@nestjs/testing';
import { ListEventsUseCase } from './list-events.use-case';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { EventType, Gender } from '@baby-tracker/shared-types';
import {
  BabyNotFoundException,
  ForbiddenBabyAccessException,
} from '../../../babies/domain/errors/baby.errors';
import { Event } from '../../domain/entities/event.entity';
import { Baby } from '../../../babies/domain/entities/baby.entity';

describe('ListEventsUseCase', () => {
  let useCase: ListEventsUseCase;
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

  const mockEvents = [
    new Event(
      'event-1',
      mockBabyId,
      EventType.FEED,
      new Date('2026-07-27T10:00:00.000Z'),
      'Feed 1',
      mockOwnerId,
      new Date('2026-07-27T10:00:00.000Z'),
      new Date('2026-07-27T10:00:00.000Z'),
    ),
    new Event(
      'event-2',
      mockBabyId,
      EventType.DIAPER,
      new Date('2026-07-27T11:00:00.000Z'),
      'Diaper change',
      mockOwnerId,
      new Date('2026-07-27T11:00:00.000Z'),
      new Date('2026-07-27T11:00:00.000Z'),
    ),
  ];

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
        ListEventsUseCase,
        { provide: IEventRepository, useValue: mockEventRepoProvider },
        { provide: BabyOwnershipService, useValue: mockBabyOwnershipProvider },
      ],
    }).compile();

    useCase = module.get<ListEventsUseCase>(ListEventsUseCase);
    eventRepo = module.get(IEventRepository);
    babyOwnership = module.get(BabyOwnershipService);
  });

  it('should list events with filters and default limit', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    eventRepo.findByBaby.mockResolvedValue({ items: mockEvents, nextCursor: 'event-2' });

    const query = {
      type: EventType.FEED,
      from: '2026-07-27T00:00:00.000Z',
      to: '2026-07-27T23:59:59.000Z',
    };

    const result = await useCase.execute(mockBabyId, mockOwnerId, query);

    expect(babyOwnership.assertOwnership).toHaveBeenCalledWith(mockBabyId, mockOwnerId);
    expect(eventRepo.findByBaby).toHaveBeenCalledWith(mockBabyId, {
      type: EventType.FEED,
      from: new Date('2026-07-27T00:00:00.000Z'),
      to: new Date('2026-07-27T23:59:59.000Z'),
      limit: 20,
      cursor: undefined,
      search: undefined,
    });
    expect(result.items).toHaveLength(2);
    expect(result.items[0].id).toBe('event-1');
    expect(result.nextCursor).toBe('event-2');
  });

  it('should respect custom limit in query', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    eventRepo.findByBaby.mockResolvedValue({ items: [mockEvents[0]], nextCursor: null });

    const query = { limit: 10 };
    await useCase.execute(mockBabyId, mockOwnerId, query);

    expect(eventRepo.findByBaby).toHaveBeenCalledWith(mockBabyId, {
      type: undefined,
      from: undefined,
      to: undefined,
      limit: 10,
      cursor: undefined,
      search: undefined,
    });
  });

  it('should throw BabyNotFoundException when baby is not found', async () => {
    babyOwnership.assertOwnership.mockRejectedValue(new BabyNotFoundException(mockBabyId));

    await expect(useCase.execute(mockBabyId, mockOwnerId, {})).rejects.toThrow(
      BabyNotFoundException,
    );
    expect(eventRepo.findByBaby).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenBabyAccessException when caller does not own baby', async () => {
    babyOwnership.assertOwnership.mockRejectedValue(new ForbiddenBabyAccessException());

    await expect(useCase.execute(mockBabyId, mockOwnerId, {})).rejects.toThrow(
      ForbiddenBabyAccessException,
    );
    expect(eventRepo.findByBaby).not.toHaveBeenCalled();
  });

  it('should include growth details in timeline items', async () => {
    babyOwnership.assertOwnership.mockResolvedValue(mockBaby);
    const growthEvent = new Event(
      'event-growth',
      mockBabyId,
      EventType.GROWTH,
      new Date('2026-07-27T12:00:00.000Z'),
      'Checkup',
      mockOwnerId,
      new Date('2026-07-27T12:00:00.000Z'),
      new Date('2026-07-27T12:00:00.000Z'),
      undefined,
      undefined,
      { weight: 6.5, height: 62.0 },
    );
    eventRepo.findByBaby.mockResolvedValue({ items: [growthEvent], nextCursor: null });

    const result = await useCase.execute(mockBabyId, mockOwnerId, {});

    expect(result.items[0].growth).toEqual({ weight: 6.5, height: 62.0 });
  });
});
