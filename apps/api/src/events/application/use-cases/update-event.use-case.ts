import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { EventResponse, EventType } from '@baby-tracker/shared-types';
import { EventNotFoundException } from '../../domain/errors/event.errors';
import { UpdateEventDto } from '../dtos/update-event.dto';
import { Event } from '../../domain/entities/event.entity';

@Injectable()
export class UpdateEventUseCase {
  constructor(
    @Inject(IEventRepository)
    private readonly eventRepo: IEventRepository,
    private readonly babyOwnership: BabyOwnershipService,
  ) {}

  async execute(
    babyId: string,
    eventId: string,
    ownerId: string,
    dto: UpdateEventDto,
  ): Promise<EventResponse> {
    await this.babyOwnership.assertOwnership(babyId, ownerId);

    const existing = await this.eventRepo.findById(eventId);
    if (!existing || existing.babyId !== babyId) {
      throw new EventNotFoundException(eventId);
    }

    const hasWeightField = dto.weight !== undefined;
    const hasHeightField = dto.height !== undefined;

    let growthPayload: { weight: number; height: number | null } | undefined;

    if (existing.type !== EventType.GROWTH) {
      if ((hasWeightField && dto.weight !== null) || (hasHeightField && dto.height !== null)) {
        throw new BadRequestException('weight and height are only supported for GROWTH events');
      }
    } else if (hasWeightField || hasHeightField) {
      const nextWeight = hasWeightField ? (dto.weight ?? null) : (existing.growth?.weight ?? null);
      const nextHeight = hasHeightField ? (dto.height ?? null) : (existing.growth?.height ?? null);

      if (nextWeight === null) {
        throw new BadRequestException('weight is required for GROWTH events');
      }

      growthPayload = {
        weight: nextWeight,
        height: nextHeight,
      };
    }

    const hasEndTimeField = dto.endTime !== undefined;
    let sleepPayload: { endTime: Date } | undefined;

    if (existing.type !== EventType.SLEEP) {
      if (hasEndTimeField && dto.endTime !== null) {
        throw new BadRequestException('endTime is only supported for SLEEP events');
      }
    } else if (dto.occurredAt !== undefined || hasEndTimeField) {
      const nextOccurredAt = dto.occurredAt ? new Date(dto.occurredAt) : existing.occurredAt;
      const nextEndTime = dto.endTime ? new Date(dto.endTime) : (existing.sleep?.endTime ?? null);

      if (nextEndTime === null) {
        throw new BadRequestException('endTime is required for SLEEP events');
      }
      if (nextEndTime.getTime() <= nextOccurredAt.getTime()) {
        throw new BadRequestException('endTime must be after occurredAt');
      }
      if (hasEndTimeField) {
        sleepPayload = { endTime: nextEndTime };
      }
    }

    const event = await this.eventRepo.update(eventId, {
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
      note: dto.note,
      ...(growthPayload ? { growth: growthPayload } : {}),
      ...(sleepPayload ? { sleep: sleepPayload } : {}),
    });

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
