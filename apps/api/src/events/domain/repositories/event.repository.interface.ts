import { Event } from '../entities/event.entity';
import { EventType } from '@baby-tracker/shared-types';

export interface ListEventsFilter {
  type?: EventType;
  from?: Date;
  to?: Date;
  limit?: number;
  cursor?: string;
  search?: string;
}

export interface EventTimelinePage {
  items: Event[];
  nextCursor: string | null;
}

export interface GrowthEventInput {
  weight: number;
  height?: number | null;
}

export interface SleepEventInput {
  endTime: Date;
}

export interface IEventRepository {
  create(event: {
    babyId: string;
    type: EventType;
    occurredAt: Date;
    note: string;
    createdBy: string;
    growth?: GrowthEventInput;
    sleep?: SleepEventInput;
  }): Promise<Event>;

  update(
    id: string,
    event: {
      occurredAt?: Date;
      note?: string;
      growth?: GrowthEventInput;
      sleep?: SleepEventInput;
    },
  ): Promise<Event>;

  findById(id: string): Promise<Event | null>;

  findByBaby(babyId: string, filter: ListEventsFilter): Promise<EventTimelinePage>;

  delete(id: string): Promise<void>;
}

export const IEventRepository = Symbol('IEventRepository');
