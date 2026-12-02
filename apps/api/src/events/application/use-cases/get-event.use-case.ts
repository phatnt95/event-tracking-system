import { Inject, Injectable } from '@nestjs/common';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { EventResponse } from '@baby-tracker/shared-types';
import { EventNotFoundException } from '../../domain/errors/event.errors';
import { Event } from '../../domain/entities/event.entity';

@Injectable()
export class GetEventUseCase {
  constructor(
    @Inject(IEventRepository)
    private readonly eventRepo: IEventRepository,
    private readonly babyOwnership: BabyOwnershipService,
  ) {}

  async execute(babyId: string, eventId: string, ownerId: string): Promise<EventResponse> {
    await this.babyOwnership.assertOwnership(babyId, ownerId);

    const event = await this.eventRepo.findById(eventId);
    if (!event || event.babyId !== babyId) {
      throw new EventNotFoundException(eventId);
    }

    return this.toResponse(event);
  }

  private toResponse(event: Event): EventResponse {
    return {
      id: event.id,
      babyId: event.babyId,
      type: event.type,
      occurredAt: event.occurredAt.toISOString(),
      note: event.note,
      createdBy: event.createdBy,
      createdAt: event.createdAt.toISOString(),
      updatedAt: event.updatedAt.toISOString(),
      ...(event.growth ? { growth: event.growth } : {}),
      ...(event.sleep ? { sleep: { endTime: event.sleep.endTime.toISOString() } } : {}),
    };
  }
}
