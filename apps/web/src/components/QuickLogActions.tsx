'use client';

import Link from 'next/link';
import { Activity, Droplets, Moon, Pill, Syringe, TrendingUp } from 'lucide-react';
import { EventType } from '@baby-tracker/shared-types';

export const QUICK_LOG_ACTIONS = [
  { type: EventType.FEED, label: 'Feed', icon: Droplets, color: 'text-orange-500' },
  { type: EventType.DIAPER, label: 'Diaper', icon: Activity, color: 'text-emerald-500' },
  { type: EventType.SLEEP, label: 'Sleep', icon: Moon, color: 'text-indigo-500' },
  { type: EventType.MEDICINE, label: 'Medicine', icon: Pill, color: 'text-purple-500' },
  { type: EventType.GROWTH, label: 'Growth', icon: TrendingUp, color: 'text-blue-500' },
  { type: EventType.VACCINE, label: 'Vaccine', icon: Syringe, color: 'text-pink-500' },
] as const;

interface QuickLogActionsProps {
  onSelect?: (type: EventType) => void;
  hrefForType?: (type: EventType) => string;
}

const ITEM_CLASS_NAME =
  'flex flex-col items-center justify-center p-3 rounded-2xl border border-[var(--border)] hover:border-[var(--primary)]/40 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition group';

export default function QuickLogActions({ onSelect, hrefForType }: QuickLogActionsProps) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
      {QUICK_LOG_ACTIONS.map((item) => {
        const content = (
          <>
            <item.icon
              className={`h-5 w-5 ${item.color} mb-1 group-hover:scale-110 transition-transform`}
            />
            <span className="text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
              {item.label}
            </span>
          </>
        );

        if (hrefForType) {
          return (
            <Link key={item.type} href={hrefForType(item.type)} className={ITEM_CLASS_NAME}>
              {content}
            </Link>
          );
        }

        return (
          <button
            key={item.type}
            type="button"
            onClick={() => onSelect?.(item.type)}
            className={ITEM_CLASS_NAME}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
