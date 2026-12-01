import { Inject, Injectable } from '@nestjs/common';
import { IFeedEventRepository } from '../../domain/repositories/feed-event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { FeedNotFoundException } from '../../domain/errors/feed.errors';

@Injectable()
export class DeleteFeedUseCase {
  constructor(
    @Inject(IFeedEventRepository)
    private readonly feedRepo: IFeedEventRepository,
    private readonly babyOwnership: BabyOwnershipService,
  ) {}

  async execute(babyId: string, eventId: string, ownerId: string): Promise<void> {
    await this.babyOwnership.assertOwnership(babyId, ownerId);

    const feed = await this.feedRepo.findById(eventId);
    if (!feed || feed.baseEvent.babyId !== babyId) {
      throw new FeedNotFoundException(eventId);
    }

    await this.feedRepo.delete(eventId);
  }
}
