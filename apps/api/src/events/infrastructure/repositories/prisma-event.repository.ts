import { Injectable } from '@nestjs/common';
import {
  EventTimelinePage,
  GrowthEventInput,
  IEventRepository,
  ListEventsFilter,
  SleepEventInput,
} from '../../domain/repositories/event.repository.interface';
import { Event as EventEntity } from '../../domain/entities/event.entity';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  DiaperStatus,
  EventType,
  FeedType,
  PoopAmount,
  PoopColor,
  PoopConsistency,
} from '@baby-tracker/shared-types';

type PrismaEventRecord = {
  id: string;
  babyId: string;
  type: string;
  occurredAt: Date;
  note: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  feedEvent?: {
    feedType: string;
    leftDuration: number | null;
    rightDuration: number | null;
    preparedVolume: number | null;
    consumedVolume: number | null;
    brand: string | null;
    stage: string | null;
  } | null;
  diaperEvent?: {
    status: string;
    poopColor: string | null;
    poopConsistency: string | null;
    poopAmount: string | null;
    hasBlood: boolean;
    hasMucus: boolean;
  } | null;
  growthEvent?: {
    weight: number;
    height: number | null;
  } | null;
  sleepEvent?: {
    endTime: Date;
  } | null;
};

@Injectable()
export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaService) {}

  private mapToEntity(db: PrismaEventRecord): EventEntity {
    return new EventEntity(
      db.id,
      db.babyId,
      db.type as EventType,
      db.occurredAt,
      db.note,
      db.createdBy,
      db.createdAt,
      db.updatedAt,
      db.feedEvent
        ? {
            feedType: db.feedEvent.feedType as FeedType,
            leftDuration: db.feedEvent.leftDuration,
            rightDuration: db.feedEvent.rightDuration,
            preparedVolume: db.feedEvent.preparedVolume,
            consumedVolume: db.feedEvent.consumedVolume,
            brand: db.feedEvent.brand,
            stage: db.feedEvent.stage,
          }
        : undefined,
      db.diaperEvent
        ? {
            status: db.diaperEvent.status as DiaperStatus,
            poopColor: db.diaperEvent.poopColor as PoopColor | null,
            poopConsistency: db.diaperEvent.poopConsistency as PoopConsistency | null,
            poopAmount: db.diaperEvent.poopAmount as PoopAmount | null,
            hasBlood: db.diaperEvent.hasBlood,
            hasMucus: db.diaperEvent.hasMucus,
          }
        : undefined,
      db.growthEvent
        ? {
            weight: db.growthEvent.weight,
            height: db.growthEvent.height,
          }
        : undefined,
      db.sleepEvent
        ? {
            endTime: db.sleepEvent.endTime,
          }
        : undefined,
    );
  }

  async create(event: {
    babyId: string;
    type: EventType;
    occurredAt: Date;
    note: string;
    createdBy: string;
    growth?: GrowthEventInput;
    sleep?: SleepEventInput;
  }): Promise<EventEntity> {
    const db = await this.prisma.event.create({
      data: {
        babyId: event.babyId,
        type: event.type,
        occurredAt: event.occurredAt,
        note: event.note,
        createdBy: event.createdBy,
        ...(event.growth
          ? {
              growthEvent: {
                create: {
                  weight: event.growth.weight,
                  height: event.growth.height ?? null,
                },
              },
            }
          : {}),
        ...(event.sleep
          ? {
              sleepEvent: {
                create: {
                  endTime: event.sleep.endTime,
                },
              },
            }
          : {}),
      },
      include: { feedEvent: true, diaperEvent: true, growthEvent: true, sleepEvent: true },
    });
    return this.mapToEntity(db);
  }

  async update(
    id: string,
    event: {
      occurredAt?: Date;
      note?: string;
      growth?: GrowthEventInput;
      sleep?: SleepEventInput;
    },
  ): Promise<EventEntity> {
    const db = await this.prisma.event.update({
      where: { id },
      data: {
        occurredAt: event.occurredAt,
        note: event.note,
        ...(event.growth
          ? {
              growthEvent: {
                upsert: {
                  create: {
                    weight: event.growth.weight,
                    height: event.growth.height ?? null,
                  },
                  update: {
                    weight: event.growth.weight,
                    height: event.growth.height ?? null,
                  },
                },
              },
            }
          : {}),
        ...(event.sleep
          ? {
              sleepEvent: {
                upsert: {
                  create: {
                    endTime: event.sleep.endTime,
                  },
                  update: {
                    endTime: event.sleep.endTime,
                  },
                },
              },
            }
          : {}),
      },
      include: { feedEvent: true, diaperEvent: true, growthEvent: true, sleepEvent: true },
    });
    return this.mapToEntity(db);
  }

  async findById(id: string): Promise<EventEntity | null> {
    const db = await this.prisma.event.findUnique({
      where: { id },
      include: { feedEvent: true, diaperEvent: true, growthEvent: true, sleepEvent: true },
    });
    if (!db) return null;
    return this.mapToEntity(db);
  }

  async findByBaby(babyId: string, filter: ListEventsFilter): Promise<EventTimelinePage> {
    const pageSize = filter.limit ?? 20;
    const db = await this.prisma.event.findMany({
      where: {
        babyId,
        ...(filter.type ? { type: filter.type } : {}),
        ...(filter.search ? { note: { contains: filter.search, mode: 'insensitive' } } : {}),
        ...(filter.from || filter.to
          ? {
              occurredAt: {
                ...(filter.from ? { gte: filter.from } : {}),
                ...(filter.to ? { lte: filter.to } : {}),
              },
            }
          : {}),
      },
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
      include: { feedEvent: true, diaperEvent: true, growthEvent: true, sleepEvent: true },
      ...(filter.cursor ? { cursor: { id: filter.cursor }, skip: 1 } : {}),
      take: pageSize + 1,
    });
    const hasNextPage = db.length > pageSize;
    const items = db.slice(0, pageSize).map((event: PrismaEventRecord) => this.mapToEntity(event));
    return {
      items,
      nextCursor: hasNextPage ? (items.at(-1)?.id ?? null) : null,
    };
  }

  async delete(id: string): Promise<void> {
    await this.prisma.event.delete({ where: { id } });
  }
}
