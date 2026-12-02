'use client';

import { Ruler, Weight } from 'lucide-react';
import { DashboardLastGrowth } from '@baby-tracker/shared-types';

interface CurrentStatsCardProps {
  hasSelectedBaby: boolean;
  lastGrowth: DashboardLastGrowth | null;
  isLoading: boolean;
  error: string | null;
}

function formatUpdatedAt(occurredAt: string): string {
  return new Date(occurredAt).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function CurrentStatsCard({
  hasSelectedBaby,
  lastGrowth,
  isLoading,
  error,
}: CurrentStatsCardProps) {
  return (
    <section className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--card-bg)] p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-500">
          Current stats
        </h2>
        {hasSelectedBaby && !isLoading && !error && (
          <span className="text-xs text-neutral-400">
            {lastGrowth ? `Updated ${formatUpdatedAt(lastGrowth.occurredAt)}` : 'No growth log yet'}
          </span>
        )}
      </div>

      {!hasSelectedBaby ? (
        <p className="text-sm text-neutral-500">Select a baby to view their stats.</p>
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-4">
          {[0, 1].map((index) => (
            <div
              key={index}
              className="h-20 animate-pulse rounded-2xl bg-neutral-100 dark:bg-neutral-900"
            />
          ))}
        </div>
      ) : error ? (
        <p className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col justify-center rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900/40">
            <span className="mb-1 flex items-center text-xs text-neutral-500">
              <Weight className="mr-1 h-3.5 w-3.5" />
              Weight
            </span>
            <strong className="text-lg">{lastGrowth ? `${lastGrowth.weight} kg` : '—'}</strong>
          </div>
          <div className="flex flex-col justify-center rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900/40">
            <span className="mb-1 flex items-center text-xs text-neutral-500">
              <Ruler className="mr-1 h-3.5 w-3.5" />
              Height
            </span>
            <strong className="text-lg">
              {lastGrowth && typeof lastGrowth.height === 'number'
                ? `${lastGrowth.height} cm`
                : '—'}
            </strong>
          </div>
        </div>
      )}
    </section>
  );
}
