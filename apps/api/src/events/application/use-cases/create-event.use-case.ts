import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { CreateEventDto } from '../dtos/create-event.dto';
import { IEventRepository } from '../../domain/repositories/event.repository.interface';
import { BabyOwnershipService } from '../../../babies/application/services/baby-ownership.service';
import { EventResponse, EventType } from '@baby-tracker/shared-types';
import { Event } from '../../domain/entities/event.entity';

@Injectable()
export class CreateEventUseCase {
  constructor(
    @Inject(IEventRepository)
    private readonly eventRepo: IEventRepository,
    private readonly babyOwnership: BabyOwnershipService,
  ) {}

  async execute(babyId: string, ownerId: string, dto: CreateEventDto): Promise<EventResponse> {
    await this.babyOwnership.assertOwnership(babyId, ownerId);

    const hasWeight = dto.weight !== undefined && dto.weight !== null;
    const hasHeight = dto.height !== undefined && dto.height !== null;

    let growthPayload: { weight: number; height: number | null } | undefined;

    if (dto.type === EventType.GROWTH) {
      if (dto.weight === undefined || dto.weight === null) {
        throw new BadRequestException('weight is required for GROWTH events');
      }
      growthPayload = {
        weight: dto.weight,
        height: dto.height ?? null,
      };
    } else if (hasWeight || hasHeight) {
      throw new BadRequestException('weight and height are only supported for GROWTH events');
    }

    const hasEndTime = dto.endTime !== undefined && dto.endTime !== null;
    let sleepPayload: { endTime: Date } | undefined;

    if (dto.type === EventType.SLEEP) {
      if (!dto.endTime) {
        throw new BadRequestException('endTime is required for SLEEP events');
      }
      const occurredAtDate = new Date(dto.occurredAt);
      const endTimeDate = new Date(dto.endTime);
      if (endTimeDate.getTime() <= occurredAtDate.getTime()) {
        throw new BadRequestException('endTime must be after occurredAt');
      }
      sleepPayload = { endTime: endTimeDate };
    } else if (hasEndTime) {
      throw new BadRequestException('endTime is only supported for SLEEP events');
    }

    const event = await this.eventRepo.create({
      babyId,
      type: dto.type,
      occurredAt: new Date(dto.occurredAt),
      note: dto.note ?? '',
      createdBy: ownerId,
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
