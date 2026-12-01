import { Gender } from '@baby-tracker/shared-types';
import { Baby } from '../../domain/entities/baby.entity';
import {
  BabyNotFoundException,
  ForbiddenBabyAccessException,
} from '../../domain/errors/baby.errors';
import { IBabyRepository } from '../../domain/repositories/baby.repository.interface';
import { BabyOwnershipService } from './baby-ownership.service';

describe('BabyOwnershipService', () => {
  let service: BabyOwnershipService;
  let babyRepo: jest.Mocked<IBabyRepository>;

  const mockBaby = new Baby(
    'baby-1',
    'owner-1',
    'Bé Bơ',
    'Bơ',
    Gender.FEMALE,
    new Date('2025-01-01T00:00:00.000Z'),
    3200,
    50,
    null,
    false,
    new Date('2025-01-01T00:00:00.000Z'),
    new Date('2025-01-01T00:00:00.000Z'),
  );

  beforeEach(() => {
    babyRepo = {
      create: jest.fn(),
      update: jest.fn(),
      findById: jest.fn(),
      findByOwner: jest.fn(),
      archive: jest.fn(),
    };
    service = new BabyOwnershipService(babyRepo);
  });

  it('throws BabyNotFoundException when baby does not exist', async () => {
    babyRepo.findById.mockResolvedValue(null);

    await expect(service.assertOwnership('baby-missing', 'owner-1')).rejects.toThrow(
      BabyNotFoundException,
    );
    expect(babyRepo.findById).toHaveBeenCalledWith('baby-missing');
  });

  it('throws ForbiddenBabyAccessException when baby belongs to another owner', async () => {
    babyRepo.findById.mockResolvedValue(mockBaby);

    await expect(service.assertOwnership('baby-1', 'other-owner')).rejects.toThrow(
      ForbiddenBabyAccessException,
    );
    expect(babyRepo.findById).toHaveBeenCalledWith('baby-1');
  });

  it('returns the baby entity when ownerId matches', async () => {
    babyRepo.findById.mockResolvedValue(mockBaby);

    await expect(service.assertOwnership('baby-1', 'owner-1')).resolves.toBe(mockBaby);
    expect(babyRepo.findById).toHaveBeenCalledWith('baby-1');
  });
});
