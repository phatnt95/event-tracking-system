'use client';

import { useRef, useState } from 'react';
import { DashboardDiaperChangeStatus, DashboardResponse } from '@baby-tracker/shared-types';

export interface DailySummarySlideData {
  date: string;
  data: DashboardResponse | null;
  isLoading: boolean;
  error: string | null;
}

interface DailySummaryCarouselProps {
  selectedBabyName: string | null;
  hasSelectedBaby: boolean;
  today: DailySummarySlideData;
  yesterday: DailySummarySlideData;
}

function humanize(value: string): string {
  return value
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}

function formatTime(occurredAt: string): string {
  return new Date(occurredAt).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getDiaperStatusStyle(status: DashboardDiaperChangeStatus): string {
  switch (status) {
    case DashboardDiaperChangeStatus.NORMAL:
      return 'text-emerald-600 dark:text-emerald-400';
    case DashboardDiaperChangeStatus.CRITICAL:
      return 'text-red-600 dark:text-red-400';
    case DashboardDiaperChangeStatus.WARNING:
      return 'text-amber-600 dark:text-amber-400';
  }
}

export default function DailySummaryCarousel({
  selectedBabyName,
  hasSelectedBaby,
  today,
  yesterday,
}: DailySummaryCarouselProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el || el.clientWidth === 0) return;

    const nextIndex = Math.max(0, Math.min(1, Math.round(el.scrollLeft / el.clientWidth)));
    setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
  };

  const scrollToSlide = (index: number) => {
    setActiveIndex(index);
    const el = scrollContainerRef.current;
    if (!el || el.clientWidth === 0) return;

    el.scrollTo({ left: index * el.clientWidth, behavior: 'smooth' });
  };

  const slides = [
    {
      key: 'today',
      title: "Today's summary",
      subtitle: selectedBabyName
        ? `${selectedBabyName}'s activity for today`
        : 'Select a baby to view activity',
      emptyFeedLabel: 'No feed today',
      emptyDiaperLabel: 'No diaper today',
      emptyBabyLabel: "Add or select a baby to see today's summary.",
      ariaLabel: "Show today's summary",
      slideData: today,
    },
    {
      key: 'yesterday',
      title: "Yesterday's summary",
      subtitle: selectedBabyName
        ? `${selectedBabyName}'s activity for yesterday`
        : 'Select a baby to view activity',
      emptyFeedLabel: 'No feed yesterday',
      emptyDiaperLabel: 'No diaper yesterday',
      emptyBabyLabel: "Add or select a baby to see yesterday's summary.",
      ariaLabel: "Show yesterday's summary",
      slideData: yesterday,
    },
  ];

  return (
    <section className="rounded-3xl border border-[var(--border)] bg-[var(--card-bg)] p-6 shadow-sm">
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide) => (
          <div key={slide.key} className="w-full shrink-0 snap-start">
            <DailySummaryContent
              title={slide.title}
              subtitle={slide.subtitle}
              date={slide.slideData.date}
              data={slide.slideData.data}
              isLoading={slide.slideData.isLoading}
              error={slide.slideData.error}
              hasSelectedBaby={hasSelectedBaby}
              emptyFeedLabel={slide.emptyFeedLabel}
              emptyDiaperLabel={slide.emptyDiaperLabel}
              emptyBabyLabel={slide.emptyBabyLabel}
            />
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-center gap-2">
        {slides.map((slide, index) => (
          <button
            key={slide.key}
            type="button"
            aria-label={slide.ariaLabel}
            aria-pressed={activeIndex === index}
            onClick={() => scrollToSlide(index)}
            className={
              activeIndex === index
                ? 'h-2 w-5 rounded-full bg-[var(--primary)] transition-all'
                : 'h-2 w-2 rounded-full bg-neutral-300 transition-all hover:bg-neutral-400 dark:bg-neutral-700'
            }
          />
        ))}
      </div>
    </section>
  );
}

function DailySummaryContent({
  title,
  subtitle,
  date,
  data,
  isLoading,
  error,
  hasSelectedBaby,
  emptyFeedLabel,
  emptyDiaperLabel,
  emptyBabyLabel,
}: {
  title: string;
  subtitle: string;
  date: string;
  data: DashboardResponse | null;
  isLoading: boolean;
  error: string | null;
  hasSelectedBaby: boolean;
  emptyFeedLabel: string;
  emptyDiaperLabel: string;
  emptyBabyLabel: string;
}) {
  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-500">
            {title}
          </h2>
          <p className="mt-1 text-xs text-neutral-500">{subtitle}</p>
        </div>
        <span className="text-xs text-neutral-400">{date}</span>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-2xl bg-neutral-100 dark:bg-neutral-900"
            />
          ))}
        </div>
      ) : error ? (
        <p className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </p>
      ) : !hasSelectedBaby ? (
        <p className="text-sm text-neutral-500">{emptyBabyLabel}</p>
      ) : data ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <DashboardCard
            label="Bottle milk"
            value={`${data.milkIntakeMl} ml`}
            detail="formula & expressed milk"
          />
          <DashboardCard
            label="Breastfeeding"
            value={`${data.breastfeedingTotalDurationMinutes} min`}
            detail={`Left ${data.breastfeedingLeftDurationMinutes} · Right ${data.breastfeedingRightDurationMinutes}`}
          />
          <DashboardCard
            label="Diaper changes"
            value={`${data.diaperChangeCount}`}
            detail={humanize(data.diaperChangeStatus)}
            valueClassName={getDiaperStatusStyle(data.diaperChangeStatus)}
          />
          <DashboardCard label="Pee" value={`${data.peeCount}`} detail="times" />
          <DashboardCard label="Poop" value={`${data.poopCount}`} detail="times" />
          <DashboardCard
            label="Last feeding"
            value={data.lastFeeding ? formatTime(data.lastFeeding.occurredAt) : '—'}
            detail={data.lastFeeding ? humanize(data.lastFeeding.feedType) : emptyFeedLabel}
          />
          <DashboardCard
            label="Last diaper"
            value={data.lastDiaper ? formatTime(data.lastDiaper.occurredAt) : '—'}
            detail={data.lastDiaper ? humanize(data.lastDiaper.status) : emptyDiaperLabel}
          />
        </div>
      ) : (
        <p className="text-sm text-neutral-500">No dashboard data is available yet.</p>
      )}
    </>
  );
}

function DashboardCard({
  label,
  value,
  detail,
  valueClassName = '',
}: {
  label: string;
  value: string;
  detail: string;
  valueClassName?: string;
}) {
  return (
    <article className="rounded-2xl border border-[var(--border)] bg-neutral-50/60 p-4 dark:bg-neutral-900/30">
      <p className="text-xs font-medium text-neutral-500">{label}</p>
      <p
        className={`mt-2 text-xl font-bold tracking-tight text-neutral-800 dark:text-white ${valueClassName}`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-neutral-400">{detail}</p>
    </article>
  );
}
