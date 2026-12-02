import { IsString, IsEnum, IsDateString, IsOptional, IsNumber, IsPositive } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { EventType } from '@baby-tracker/shared-types';

export class CreateEventDto {
  @ApiProperty({
    enum: EventType,
    example: EventType.SLEEP,
    description: 'Type of the baby event',
  })
  @IsEnum(EventType, { message: 'type must be a valid EventType' })
  type!: EventType;

  @ApiProperty({
    example: '2026-07-27T08:00:00.000Z',
    description: 'When the event occurred (ISO 8601)',
  })
  @IsDateString({}, { message: 'occurredAt must be a valid ISO date string' })
  occurredAt!: string;

  @ApiProperty({
    example: 'Baby slept through the night.',
    description: 'Optional note about the event',
    required: false,
    default: '',
  })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiProperty({
    example: 6.5,
    description: 'Weight in kg (only for GROWTH events)',
    required: false,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  weight?: number;

  @ApiProperty({
    example: 62.5,
    description: 'Height in cm (only for GROWTH events)',
    required: false,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  height?: number;

  @ApiProperty({
    example: '2026-07-27T09:30:00.000Z',
    description: 'When the sleep ended (ISO 8601, only for SLEEP events)',
    required: false,
  })
  @IsDateString({}, { message: 'endTime must be a valid ISO date string' })
  @IsOptional()
  endTime?: string;
}
