import { Inject, Injectable } from '@nestjs/common';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { EventTimelineResponse, TimelineEventResponse } from '@baby-tracker/shared-types';
import { ListEventsQueryDto } from '../dtos/list-events-query.dto';
import { Event } from '../../domain/entities/event.entity';

@Injectable()
export class ListEventsUseCase {
  constructor(
    @Inject(IEventRepository)
    private readonly eventRepo: IEventRepository,
    private readonly babyOwnership: BabyOwnershipService,
  ) {}

  async execute(
    babyId: string,
    ownerId: string,
    query: ListEventsQueryDto,
  ): Promise<EventTimelineResponse> {
    await this.babyOwnership.assertOwnership(babyId, ownerId);

    const page = await this.eventRepo.findByBaby(babyId, {
      type: query.type,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      limit: query.limit ?? 20,
      cursor: query.cursor,
      search: query.search?.trim() || undefined,
    });

    return {
      items: page.items.map((event) => this.toResponse(event)),
      nextCursor: page.nextCursor,
    };
  }

  private toResponse(event: Event): TimelineEventResponse {
    return {
      id: event.id,
      babyId: event.babyId,
      type: event.type,
      occurredAt: event.occurredAt.toISOString(),
      note: event.note,
      createdBy: event.createdBy,
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.updatedAt.toISOString(),
      feed: event.feed,
      diaper: event.diaper,
      growth: event.growth,
      sleep: event.sleep ? { endTime: event.sleep.endTime.toISOString() } : undefined,
    };
  }
}
