import { Inject, Injectable } from '@nestjs/common';
import { Baby } from '../../domain/entities/baby.entity';
import {
  BabyNotFoundException,
  ForbiddenBabyAccessException,
} from '../../domain/errors/baby.errors';
import { IBabyRepository } from '../../domain/repositories/baby.repository.interface';

@Injectable()
export class BabyOwnershipService {
  constructor(
    @Inject(IBabyRepository)
    private readonly babyRepo: IBabyRepository,
  ) {}

  async assertOwnership(babyId: string, ownerId: string): Promise<Baby> {
    const baby = await this.babyRepo.findById(babyId);
    if (!baby) {
      throw new BabyNotFoundException(babyId);
    }
    if (baby.ownerId !== ownerId) {
      throw new ForbiddenBabyAccessException();
    }
    return baby;
  }
}
