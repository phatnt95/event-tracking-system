import { Inject, Injectable } from '@nestjs/common';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { DiaperNotFoundException } from '../../domain/errors/diaper.errors';
import { IDiaperEventRepository } from '../../domain/repositories/diaper-event.repository.interface';

@Injectable()
export class DeleteDiaperUseCase {
  constructor(
    @Inject(IDiaperEventRepository) private readonly diaperRepo: IDiaperEventRepository,
    private readonly babyOwnership: BabyOwnershipService,
  ) {}

  async execute(babyId: string, eventId: string, ownerId: string): Promise<void> {
    await this.babyOwnership.assertOwnership(babyId, ownerId);
    const diaper = await this.diaperRepo.findByEventId(eventId);
    if (!diaper || diaper.event?.babyId !== babyId) throw new DiaperNotFoundException(eventId);
    await this.diaperRepo.delete(eventId);
  }
}
