import { Inject, Injectable } from '@nestjs/common';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { EventNotFoundException } from '../../domain/errors/event.errors';

@Injectable()
export class DeleteEventUseCase {
  constructor(
    @Inject(IEventRepository)
    private readonly eventRepo: IEventRepository,
    private readonly babyOwnership: BabyOwnershipService,
  ) {}

  async execute(babyId: string, eventId: string, ownerId: string): Promise<void> {
    await this.babyOwnership.assertOwnership(babyId, ownerId);

    const event = await this.eventRepo.findById(eventId);
    if (!event || event.babyId !== babyId) {
      throw new EventNotFoundException(eventId);
    }

    await this.eventRepo.delete(eventId);
  }
}
