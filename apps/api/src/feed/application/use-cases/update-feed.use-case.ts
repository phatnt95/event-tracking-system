import { Inject, Injectable } from '@nestjs/common';
import { IFeedEventRepository } from '../../domain/repositories/feed-event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { UpdateFeedDto } from '../dtos/update-feed.dto';
import { FeedResponse, EventType } from '@baby-tracker/shared-types';
import { FeedNotFoundException, InvalidFeedVolumeException } from '../../domain/errors/feed.errors';
import { FeedEvent } from '../../domain/entities/feed-event.entity';

@Injectable()
export class UpdateFeedUseCase {
  constructor(
    @Inject(IFeedEventRepository)
    private readonly feedRepo: IFeedEventRepository,
    private readonly babyOwnership: BabyOwnershipService,
  ) {}

  async execute(
    babyId: string,
    eventId: string,
    ownerId: string,
    dto: UpdateFeedDto,
  ): Promise<FeedResponse> {
    await this.babyOwnership.assertOwnership(babyId, ownerId);

    const existing = await this.feedRepo.findById(eventId);
    if (!existing || existing.baseEvent.babyId !== babyId) {
      throw new FeedNotFoundException(eventId);
    }

    const prepVolume =
      dto.preparedVolume !== undefined ? dto.preparedVolume : existing.preparedVolume;
    const consVolume =
      dto.consumedVolume !== undefined ? dto.consumedVolume : existing.consumedVolume;

    if (
      prepVolume !== undefined &&
      prepVolume !== null &&
      consVolume !== undefined &&
      consVolume !== null &&
      consVolume > prepVolume
    ) {
      throw new InvalidFeedVolumeException();
    }

    const updated = await this.feedRepo.update(eventId, {
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
      note: dto.note,
      feedType: dto.feedType,
      leftDuration: dto.leftDuration,
      rightDuration: dto.rightDuration,
      preparedVolume: dto.preparedVolume,
      consumedVolume: dto.consumedVolume,
      brand: dto.brand,
      stage: dto.stage,
    });

    return this.toResponse(updated);
  }

  private toResponse(feed: FeedEvent): FeedResponse {
    return {
      id: feed.baseEvent.id,
      eventId: feed.eventId,
      babyId: feed.baseEvent.babyId,
      type: EventType.FEED,
      feedType: feed.feedType,
      occurredAt: feed.baseEvent.occurredAt.toISOString(),
      note: feed.baseEvent.note,
      createdBy: feed.baseEvent.createdBy,
      leftDuration: feed.leftDuration,
      rightDuration: feed.rightDuration,
      preparedVolume: feed.preparedVolume,
      consumedVolume: feed.consumedVolume,
      brand: feed.brand,
      stage: feed.stage,
      createdAt: feed.baseEvent.createdAt.toISOString(),
      updatedAt: feed.baseEvent.updatedAt.toISOString(),
    };
  }
}
