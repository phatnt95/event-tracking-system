import { IsString, IsDateString, IsOptional, IsNumber, IsPositive } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateEventDto {
  @ApiProperty({
    example: '2026-07-27T09:00:00.000Z',
    description: 'Corrected timestamp of when the event occurred (ISO 8601)',
    required: false,
  })
  @IsDateString({}, { message: 'occurredAt must be a valid ISO date string' })
  @IsOptional()
  occurredAt?: string;

  @ApiProperty({
    example: 'Updated note.',
    description: 'Updated note about the event',
    required: false,
  })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiProperty({
    example: 6.8,
    description: 'Updated weight in kg (only for GROWTH events)',
    required: false,
    nullable: true,
    type: Number,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  weight?: number | null;

  @ApiProperty({
    example: 63.0,
    description: 'Updated height in cm (only for GROWTH events)',
    required: false,
    nullable: true,
    type: Number,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  height?: number | null;

  @ApiProperty({
    example: '2026-07-27T09:30:00.000Z',
    description: 'Updated sleep end time (ISO 8601, only for SLEEP events)',
    required: false,
  })
  @IsDateString({}, { message: 'endTime must be a valid ISO date string' })
  @IsOptional()
  endTime?: string;
}
