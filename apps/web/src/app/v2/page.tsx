'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  Baby,
  ChevronRight,
  Clock,
  Droplets,
  Moon,
  Pill,
  Plus,
  RefreshCw,
  Ruler,
  Syringe,
  TrendingUp,
  Weight,
} from 'lucide-react';
import {
  BabyResponse,
  DashboardDiaperChangeStatus,
  DashboardResponse,
  EventTimelineResponse,
  EventType,
  Gender,
  TimelineEventResponse,
} from '@baby-tracker/shared-types';
import { QUICK_LOG_ACTIONS } from '@/components/QuickLogActions';
import { ACTIVE_BABY_CHANGED_EVENT } from '@/components/MobileBottomNav';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { formatSleepDuration } from '@/lib/format-duration';

function formatAge(birthday: string): string {
  const birthDate = new Date(birthday);
  const today = new Date();
  let months =
    (today.getFullYear() - birthDate.getFullYear()) * 12 + today.getMonth() - birthDate.getMonth();

  if (today.getDate() < birthDate.getDate()) months -= 1;
  if (months <= 0) return 'Newborn';
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} old`;

  const years = Math.floor(months / 12);
  months %= 12;
  return `${years} year${years === 1 ? '' : 's'}${months ? ` ${months} mo` : ''}`;
}

function humanize(value: string): string {
  return value
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}

function getLocalDate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatTime(occurredAt: string): string {
  return new Date(occurredAt).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatMinutesAsDuration(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0m';
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

function getEventIcon(type: EventType) {
  switch (type) {
    case EventType.FEED:
      return <Droplets className="h-4 w-4 text-orange-500" />;
    case EventType.DIAPER:
      return <Activity className="h-4 w-4 text-emerald-500" />;
    case EventType.SLEEP:
      return <Moon className="h-4 w-4 text-indigo-500" />;
    case EventType.MEDICINE:
      return <Pill className="h-4 w-4 text-purple-500" />;
    case EventType.GROWTH:
      return <TrendingUp className="h-4 w-4 text-sky-600" />;
    case EventType.VACCINE:
      return <Syringe className="h-4 w-4 text-pink-600" />;
  }
}

function getEventBadgeColor(type: EventType): string {
  switch (type) {
    case EventType.FEED:
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case EventType.DIAPER:
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case EventType.SLEEP:
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case EventType.MEDICINE:
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case EventType.GROWTH:
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case EventType.VACCINE:
      return 'bg-pink-50 text-pink-700 border-pink-200';
  }
}

function getDiaperStatusStyle(status: DashboardDiaperChangeStatus): string {
  switch (status) {
    case DashboardDiaperChangeStatus.NORMAL:
      return 'text-emerald-700';
    case DashboardDiaperChangeStatus.CRITICAL:
      return 'text-[#DC2626]';
    case DashboardDiaperChangeStatus.WARNING:
      return 'text-amber-700';
  }
}

export default function V2DashboardPage() {
  const [babies, setBabies] = useState<BabyResponse[]>([]);
  const [selectedBabyId, setSelectedBabyId] = useState<string | null>(null);
  const [events, setEvents] = useState<TimelineEventResponse[]>([]);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [yesterdayDashboard, setYesterdayDashboard] = useState<DashboardResponse | null>(null);
  const [summaryDay, setSummaryDay] = useState<'today' | 'yesterday'>('today');

  const [isLoadingBabies, setIsLoadingBabies] = useState(true);
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);
  const [isLoadingYesterdayDashboard, setIsLoadingYesterdayDashboard] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [eventsError, setEventsError] = useState<string | null>(null);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [yesterdayDashboardError, setYesterdayDashboardError] = useState<string | null>(null);

  const todayDate = getLocalDate(0);
  const yesterdayDate = getLocalDate(-1);

  const selectedBaby = useMemo(
    () => babies.find((baby) => baby.id === selectedBabyId) ?? null,
    [babies, selectedBabyId],
  );

  const loadBabies = useCallback(async () => {
    setIsLoadingBabies(true);
    setError(null);
    try {
      const result = await apiFetch<BabyResponse[]>('/babies');
      setBabies(result);
      setSelectedBabyId((currentId) => {
        if (currentId && result.some((baby) => baby.id === currentId)) {
          return currentId;
        }
        const storedId = localStorage.getItem('activeBabyId');
        if (storedId && result.some((baby) => baby.id === storedId)) {
          return storedId;
        }
        return result[0]?.id ?? null;
      });
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load baby profiles.'));
    } finally {
      setIsLoadingBabies(false);
    }
  }, []);

  const loadEvents = useCallback(async (babyId: string) => {
    setIsLoadingEvents(true);
    setEventsError(null);
    try {
      const result = await apiFetch<EventTimelineResponse>(`/babies/${babyId}/events?limit=10`);
      setEvents(result.items);
    } catch (err: unknown) {
      setEvents([]);
      setEventsError(getErrorMessage(err, 'Failed to load recent events.'));
    } finally {
      setIsLoadingEvents(false);
    }
  }, []);

  const loadDashboard = useCallback(async (babyId: string) => {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const todayTargetDate = getLocalDate(0);
    const yesterdayTargetDate = getLocalDate(-1);

    const loadToday = async () => {
      setIsLoadingDashboard(true);
      setDashboardError(null);
      try {
        const params = new URLSearchParams({
          babyId,
          date: todayTargetDate,
          timeZone,
        });
        const result = await apiFetch<DashboardResponse>(`/dashboard?${params.toString()}`);
        setDashboard(result);
      } catch (err: unknown) {
        setDashboard(null);
        setDashboardError(getErrorMessage(err, "Failed to load today's dashboard."));
      } finally {
        setIsLoadingDashboard(false);
      }
    };

    const loadYesterday = async () => {
      setIsLoadingYesterdayDashboard(true);
      setYesterdayDashboardError(null);
      try {
        const params = new URLSearchParams({
          babyId,
          date: yesterdayTargetDate,
          timeZone,
        });
        const result = await apiFetch<DashboardResponse>(`/dashboard?${params.toString()}`);
        setYesterdayDashboard(result);
      } catch (err: unknown) {
        setYesterdayDashboard(null);
        setYesterdayDashboardError(getErrorMessage(err, "Failed to load yesterday's dashboard."));
      } finally {
        setIsLoadingYesterdayDashboard(false);
      }
    };

    await Promise.all([loadToday(), loadYesterday()]);
  }, []);

  useEffect(() => {
    void loadBabies();
  }, [loadBabies]);

  useEffect(() => {
    if (selectedBabyId) {
      localStorage.setItem('activeBabyId', selectedBabyId);
      window.dispatchEvent(new Event(ACTIVE_BABY_CHANGED_EVENT));
      void loadEvents(selectedBabyId);
      void loadDashboard(selectedBabyId);
    } else {
      setEvents([]);
      setDashboard(null);
      setYesterdayDashboard(null);
      setEventsError(null);
      setDashboardError(null);
      setYesterdayDashboardError(null);
    }
  }, [loadDashboard, loadEvents, selectedBabyId]);

  const latestSleepEvent = useMemo(
    () =>
      events.find((event) => event.type === EventType.SLEEP && Boolean(event.sleep?.endTime)) ??
      null,
    [events],
  );

  const latestSleepDuration = useMemo(() => {
    if (!latestSleepEvent?.sleep?.endTime) return null;
    return formatSleepDuration(latestSleepEvent.occurredAt, latestSleepEvent.sleep.endTime);
  }, [latestSleepEvent]);

  const sleepMinutesByDate = useMemo(() => {
    const totals: Record<string, number> = {
      [todayDate]: 0,
      [yesterdayDate]: 0,
    };

    for (const event of events) {
      if (event.type !== EventType.SLEEP || !event.sleep?.endTime) continue;
      const d = new Date(event.occurredAt);
      const localKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!(localKey in totals)) continue;

      const startMs = new Date(event.occurredAt).getTime();
      const endMs = new Date(event.sleep.endTime).getTime();
      if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs) {
        totals[localKey] += Math.round((endMs - startMs) / 60000);
      }
    }
    return totals;
  }, [events, todayDate, yesterdayDate]);

  const handleRetryAll = () => {
    if (error) {
      void loadBabies();
      return;
    }
    if (selectedBabyId) {
      void loadDashboard(selectedBabyId);
      void loadEvents(selectedBabyId);
    }
  };

  const activeSummaryData = summaryDay === 'today' ? dashboard : yesterdayDashboard;
  const activeSummaryLoading =
    summaryDay === 'today' ? isLoadingDashboard : isLoadingYesterdayDashboard;
  const activeSummaryError = summaryDay === 'today' ? dashboardError : yesterdayDashboardError;
  const activeSummaryDate = summaryDay === 'today' ? todayDate : yesterdayDate;
  const activeSleepTotalMinutes = sleepMinutesByDate[activeSummaryDate] ?? 0;

  return (
    <main className="mx-auto max-w-5xl px-4 pt-6 md:px-8 md:pt-8">
      {error && (
        <div
          role="alert"
          className="clay-card mb-6 flex flex-wrap items-center justify-between gap-3 border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626]"
        >
          <div className="flex items-center gap-2.5 font-semibold">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRetryAll}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#FECACA] bg-white px-3 py-1.5 text-xs font-bold text-[#DC2626] transition-colors hover:bg-[#FEF2F2] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Baby Selector + Current Status + Growth/Birth Stats */}
        <div className="space-y-6 lg:col-span-1">
          <section className="clay-card p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="v2-display text-sm font-bold uppercase tracking-wider text-[#475569]">
                Babies
              </h2>
              <Link
                href="/v2/babies/new"
                aria-label="Add new baby profile"
                title="Add new baby profile"
                className="clay-button flex h-8 w-8 items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
              >
                <Plus className="h-4 w-4" />
              </Link>
            </div>

            {isLoadingBabies ? (
              <div className="space-y-3">
                {[0, 1].map((index) => (
                  <div
                    key={index}
                    className="h-20 animate-pulse rounded-2xl border-2 border-[#FCE9F2] bg-[#FDF4F8]"
                  />
                ))}
              </div>
            ) : babies.length === 0 ? (
              <div className="clay-card-soft p-4 text-center">
                <p className="text-sm font-medium text-[#475569]">
                  Add a baby profile to begin tracking.
                </p>
                <Link
                  href="/v2/babies/new"
                  className="clay-button mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Baby</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {babies.map((baby) => {
                  const isSelected = selectedBabyId === baby.id;
                  return (
                    <button
                      key={baby.id}
                      type="button"
                      onClick={() => setSelectedBabyId(baby.id)}
                      className={`flex w-full items-center justify-between rounded-2xl border-2 p-3.5 text-left transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] ${
                        isSelected
                          ? 'border-[#EC4899] bg-[#FDF2F8] shadow-[0_6px_16px_-4px_rgba(236,72,153,0.22)]'
                          : 'border-[#FCE9F2] bg-white hover:border-[#FBCFE8] hover:bg-[#FDF4F8]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-2xl border-2 ${
                            baby.gender === Gender.MALE
                              ? 'border-sky-200 bg-sky-50 text-[#0284C7]'
                              : 'border-pink-200 bg-pink-50 text-[#EC4899]'
                          }`}
                        >
                          <Baby className="h-5 w-5" />
                        </span>
                        <span>
                          <span className="block text-sm font-bold text-[#0F172A]">
                            {baby.name}
                          </span>
                          <span className="block text-xs font-medium text-[#475569]">
                            {formatAge(baby.birthday)}
                          </span>
                        </span>
                      </span>
                      {isSelected && <ChevronRight className="h-4 w-4 text-[#EC4899]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Current Growth Stats */}
          <section className="clay-card p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="v2-display text-sm font-bold uppercase tracking-wider text-[#475569]">
                Growth stats
              </h2>
              {selectedBaby && !isLoadingDashboard && !dashboardError && (
                <span className="text-[11px] font-semibold text-[#475569]">
                  {dashboard?.lastGrowth
                    ? `Updated ${formatTime(dashboard.lastGrowth.occurredAt)}`
                    : 'No log yet'}
                </span>
              )}
            </div>

            {!selectedBaby ? (
              <p className="text-sm text-[#475569]">Select a baby to view growth stats.</p>
            ) : isLoadingDashboard ? (
              <div className="grid grid-cols-2 gap-3">
                {[0, 1].map((index) => (
                  <div
                    key={index}
                    className="h-20 animate-pulse rounded-2xl border-2 border-[#FCE9F2] bg-[#FDF4F8]"
                  />
                ))}
              </div>
            ) : dashboardError ? (
              <div className="rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs font-semibold text-[#DC2626]">
                <p>{dashboardError}</p>
                <button
                  type="button"
                  onClick={handleRetryAll}
                  className="mt-2 inline-flex items-center gap-1 underline cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="clay-card-soft p-3.5">
                  <span className="mb-1 flex items-center text-xs font-semibold text-[#475569]">
                    <Weight className="mr-1.5 h-3.5 w-3.5 text-[#EC4899]" />
                    Weight
                  </span>
                  <strong className="v2-display text-lg font-bold text-[#0F172A]">
                    {dashboard?.lastGrowth ? `${dashboard.lastGrowth.weight} kg` : '—'}
                  </strong>
                </div>
                <div className="clay-card-soft p-3.5">
                  <span className="mb-1 flex items-center text-xs font-semibold text-[#475569]">
                    <Ruler className="mr-1.5 h-3.5 w-3.5 text-[#0284C7]" />
                    Height
                  </span>
                  <strong className="v2-display text-lg font-bold text-[#0F172A]">
                    {dashboard?.lastGrowth && typeof dashboard.lastGrowth.height === 'number'
                      ? `${dashboard.lastGrowth.height} cm`
                      : '—'}
                  </strong>
                </div>
              </div>
            )}
          </section>

          {/* Birth Stats */}
          <section className="clay-card p-5 md:p-6">
            <h2 className="v2-display mb-4 text-sm font-bold uppercase tracking-wider text-[#475569]">
              Birth stats
            </h2>
            {selectedBaby ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="clay-card-soft p-3.5">
                  <span className="mb-1 flex items-center text-xs font-semibold text-[#475569]">
                    <Weight className="mr-1.5 h-3.5 w-3.5 text-[#EC4899]" />
                    Weight
                  </span>
                  <strong className="v2-display text-lg font-bold text-[#0F172A]">
                    {typeof selectedBaby.birthWeight === 'number'
                      ? `${selectedBaby.birthWeight} kg`
                      : '—'}
                  </strong>
                </div>
                <div className="clay-card-soft p-3.5">
                  <span className="mb-1 flex items-center text-xs font-semibold text-[#475569]">
                    <Activity className="mr-1.5 h-3.5 w-3.5 text-[#0284C7]" />
                    Height
                  </span>
                  <strong className="v2-display text-lg font-bold text-[#0F172A]">
                    {typeof selectedBaby.birthHeight === 'number'
                      ? `${selectedBaby.birthHeight} cm`
                      : '—'}
                  </strong>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#475569]">Select a baby to view birth stats.</p>
            )}
          </section>
        </div>

        {/* Right Column: Current Status + Daily Summary + Quick Log + Recent Timeline */}
        <div className="space-y-6 lg:col-span-2">
          {/* Current Status Card (Last Feeding, Last Diaper, Latest Sleep) */}
          <section className="clay-card p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="v2-display text-sm font-bold uppercase tracking-wider text-[#475569]">
                Current status
              </h2>
              {selectedBaby && (
                <span className="rounded-full border border-[#FBCFE8] bg-[#FDF2F8] px-3 py-0.5 text-xs font-bold text-[#DB2777]">
                  {selectedBaby.name}
                </span>
              )}
            </div>

            {!selectedBabyId ? (
              <p className="text-sm text-[#475569]">
                Add or select a baby to view current feeding, diaper, and sleep status.
              </p>
            ) : isLoadingDashboard && isLoadingEvents ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    className="h-24 animate-pulse rounded-2xl border-2 border-[#FCE9F2] bg-[#FDF4F8]"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="clay-card-soft p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#475569]">
                    <Droplets className="h-4 w-4 text-orange-500" />
                    <span>Last feeding</span>
                  </div>
                  <p className="v2-display mt-2 text-xl font-bold text-[#0F172A]">
                    {dashboard?.lastFeeding ? formatTime(dashboard.lastFeeding.occurredAt) : '—'}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#475569]">
                    {dashboard?.lastFeeding
                      ? `${humanize(dashboard.lastFeeding.feedType)}${
                          dashboard.lastFeeding.consumedVolume !== null
                            ? ` · ${dashboard.lastFeeding.consumedVolume} ml`
                            : ''
                        }`
                      : 'No feeding logged'}
                  </p>
                </div>

                <div className="clay-card-soft p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#475569]">
                    <Activity className="h-4 w-4 text-emerald-600" />
                    <span>Last diaper</span>
                  </div>
                  <p className="v2-display mt-2 text-xl font-bold text-[#0F172A]">
                    {dashboard?.lastDiaper ? formatTime(dashboard.lastDiaper.occurredAt) : '—'}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#475569]">
                    {dashboard?.lastDiaper
                      ? humanize(dashboard.lastDiaper.status)
                      : 'No diaper logged'}
                  </p>
                </div>

                <div className="clay-card-soft p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#475569]">
                    <Moon className="h-4 w-4 text-indigo-600" />
                    <span>Latest sleep</span>
                  </div>
                  <p className="v2-display mt-2 text-xl font-bold text-[#0F172A]">
                    {latestSleepDuration ?? '—'}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[#475569]">
                    {latestSleepEvent
                      ? `Started ${formatTime(latestSleepEvent.occurredAt)}`
                      : 'No sleep logged'}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Daily Summary (Today & Yesterday) */}
          <section className="clay-card p-5 md:p-6">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <h2 className="v2-display text-sm font-bold uppercase tracking-wider text-[#475569]">
                  {summaryDay === 'today' ? "Today's summary" : "Yesterday's summary"}
                </h2>
                <p className="mt-0.5 truncate text-xs font-medium text-[#475569]">
                  {selectedBaby ? `${selectedBaby.name} · ${activeSummaryDate}` : activeSummaryDate}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Summary day"
                className="grid w-full shrink-0 grid-cols-2 rounded-2xl border-2 border-[#FCE9F2] bg-[#FDF2F8] p-1 sm:inline-grid sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={summaryDay === 'today'}
                  onClick={() => setSummaryDay('today')}
                  className={`min-w-[88px] rounded-xl px-3.5 py-1.5 text-center text-xs font-bold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] ${
                    summaryDay === 'today'
                      ? 'bg-white text-[#DB2777] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={summaryDay === 'yesterday'}
                  onClick={() => setSummaryDay('yesterday')}
                  className={`min-w-[88px] rounded-xl px-3.5 py-1.5 text-center text-xs font-bold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] ${
                    summaryDay === 'yesterday'
                      ? 'bg-white text-[#DB2777] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Yesterday
                </button>
              </div>
            </div>

            {activeSummaryLoading ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <div
                    key={index}
                    className="h-24 animate-pulse rounded-2xl border-2 border-[#FCE9F2] bg-[#FDF4F8]"
                  />
                ))}
              </div>
            ) : activeSummaryError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] p-4 text-sm font-semibold text-[#DC2626]">
                <span>{activeSummaryError}</span>
                <button
                  type="button"
                  onClick={handleRetryAll}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#FECACA] bg-white px-3 py-1 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
              </div>
            ) : !selectedBabyId ? (
              <p className="text-sm text-[#475569]">
                Add or select a baby to view daily summary metrics.
              </p>
            ) : activeSummaryData ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                <article className="clay-card-soft p-4">
                  <p className="text-xs font-semibold text-[#475569]">Bottle milk</p>
                  <p className="v2-display mt-1.5 text-xl font-bold text-[#0F172A]">
                    {activeSummaryData.milkIntakeMl} ml
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">
                    {activeSummaryData.feedCount} feed{activeSummaryData.feedCount === 1 ? '' : 's'}
                  </p>
                </article>

                <article className="clay-card-soft p-4">
                  <p className="text-xs font-semibold text-[#475569]">Breastfeeding</p>
                  <p className="v2-display mt-1.5 text-xl font-bold text-[#0F172A]">
                    {activeSummaryData.breastfeedingTotalDurationMinutes} min
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">
                    L {activeSummaryData.breastfeedingLeftDurationMinutes}m · R{' '}
                    {activeSummaryData.breastfeedingRightDurationMinutes}m
                  </p>
                </article>

                <article className="clay-card-soft p-4">
                  <p className="text-xs font-semibold text-[#475569]">Diaper changes</p>
                  <p
                    className={`v2-display mt-1.5 text-xl font-bold ${getDiaperStatusStyle(
                      activeSummaryData.diaperChangeStatus,
                    )}`}
                  >
                    {activeSummaryData.diaperChangeCount}
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">
                    {humanize(activeSummaryData.diaperChangeStatus)} · Pee{' '}
                    {activeSummaryData.peeCount} / Poop {activeSummaryData.poopCount}
                  </p>
                </article>

                <article className="clay-card-soft p-4">
                  <p className="text-xs font-semibold text-[#475569]">Sleep total</p>
                  <p className="v2-display mt-1.5 text-xl font-bold text-[#0F172A]">
                    {formatMinutesAsDuration(activeSleepTotalMinutes)}
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">From logged sleep</p>
                </article>

                <article className="clay-card-soft p-4">
                  <p className="text-xs font-semibold text-[#475569]">Pee count</p>
                  <p className="v2-display mt-1.5 text-xl font-bold text-[#0F172A]">
                    {activeSummaryData.peeCount}
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">times</p>
                </article>

                <article className="clay-card-soft p-4">
                  <p className="text-xs font-semibold text-[#475569]">Poop count</p>
                  <p className="v2-display mt-1.5 text-xl font-bold text-[#0F172A]">
                    {activeSummaryData.poopCount}
                  </p>
                  <p className="mt-1 text-xs text-[#475569]">times</p>
                </article>
              </div>
            ) : (
              <p className="text-sm text-[#475569]">No dashboard data is available yet.</p>
            )}
          </section>

          {/* Desktop Quick Log */}
          <section className="hidden md:block clay-card p-6">
            <div className="mb-4">
              <h2 className="v2-display text-sm font-bold uppercase tracking-wider text-[#475569]">
                Quick log
              </h2>
            </div>

            {selectedBabyId ? (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {QUICK_LOG_ACTIONS.map((item) => (
                  <Link
                    key={item.type}
                    href={`/v2/babies/${selectedBabyId}/events?type=${item.type}`}
                    className="clay-card-soft group flex flex-col items-center justify-center p-3.5 text-center transition-all duration-200 hover:border-[#EC4899] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                  >
                    <item.icon
                      className={`mb-1.5 h-5 w-5 ${item.color} transition-transform duration-200 group-hover:scale-110`}
                    />
                    <span className="text-xs font-bold text-[#0F172A]">{item.label}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#475569]">Add a baby before logging an activity.</p>
            )}
          </section>

          {/* Recent Timeline */}
          <section className="clay-card p-5 md:p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="v2-display text-sm font-bold uppercase tracking-wider text-[#475569]">
                Recent timeline
              </h2>
              {selectedBabyId && (
                <Link
                  href={`/v2/babies/${selectedBabyId}/events`}
                  className="text-xs font-bold text-[#0284C7] hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] rounded-lg px-1"
                >
                  View all
                </Link>
              )}
            </div>

            {isLoadingEvents ? (
              <div className="space-y-3">
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    className="h-20 animate-pulse rounded-2xl border-2 border-[#FCE9F2] bg-[#FDF4F8]"
                  />
                ))}
              </div>
            ) : eventsError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] p-4 text-sm font-semibold text-[#DC2626]">
                <span>{eventsError}</span>
                <button
                  type="button"
                  onClick={handleRetryAll}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#FECACA] bg-white px-3 py-1 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
              </div>
            ) : events.length === 0 ? (
              <p className="text-sm text-[#475569]">No events recorded yet.</p>
            ) : (
              <div className="relative ml-3 space-y-5 border-l-2 border-[#FBCFE8] pl-6">
                {events.map((event, index) => {
                  const previous = events[index - 1];
                  const isNewDate =
                    !previous ||
                    new Date(previous.occurredAt).toDateString() !==
                      new Date(event.occurredAt).toDateString();

                  return (
                    <article key={event.id} className="relative">
                      {isNewDate && (
                        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#475569]">
                          {new Date(event.occurredAt).toLocaleDateString([], {
                            weekday: 'long',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </p>
                      )}
                      <span className="absolute -left-[35px] top-1 rounded-full border-2 border-[#FBCFE8] bg-white p-1.5 shadow-sm">
                        {getEventIcon(event.type)}
                      </span>
                      <div className="clay-card-soft p-4">
                        <div className="flex items-start justify-between gap-3">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getEventBadgeColor(
                              event.type,
                            )}`}
                          >
                            {event.type}
                          </span>
                          <span className="flex shrink-0 items-center text-xs font-medium text-[#475569]">
                            <Clock className="mr-1 h-3.5 w-3.5" />
                            {new Date(event.occurredAt).toLocaleString([], {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>

                        {event.feed && (
                          <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-[#FCE9F2] pt-2 text-xs text-[#0F172A] sm:grid-cols-2">
                            <div>
                              <dt className="inline text-[#475569]">Feed category: </dt>
                              <dd className="inline font-semibold">
                                {humanize(event.feed.feedType)}
                              </dd>
                            </div>
                            {event.feed.consumedVolume !== null && (
                              <div>
                                <dt className="inline text-[#475569]">Consumed: </dt>
                                <dd className="inline font-semibold">
                                  {event.feed.consumedVolume} ml
                                </dd>
                              </div>
                            )}
                          </dl>
                        )}

                        {event.diaper && (
                          <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-[#FCE9F2] pt-2 text-xs text-[#0F172A] sm:grid-cols-2">
                            <div>
                              <dt className="inline text-[#475569]">Diaper status: </dt>
                              <dd className="inline font-semibold">
                                {humanize(event.diaper.status)}
                              </dd>
                            </div>
                            {event.diaper.poopColor && (
                              <div>
                                <dt className="inline text-[#475569]">Poop color: </dt>
                                <dd className="inline font-semibold">
                                  {humanize(event.diaper.poopColor)}
                                </dd>
                              </div>
                            )}
                          </dl>
                        )}

                        {event.sleep &&
                          (() => {
                            const duration = formatSleepDuration(
                              event.occurredAt,
                              event.sleep.endTime,
                            );
                            if (!duration) return null;
                            return (
                              <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-[#FCE9F2] pt-2 text-xs text-[#0F172A] sm:grid-cols-2">
                                <div>
                                  <dt className="inline text-[#475569]">Wake up: </dt>
                                  <dd className="inline font-semibold">
                                    {new Date(event.sleep.endTime).toLocaleString([], {
                                      dateStyle: 'short',
                                      timeStyle: 'short',
                                    })}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="inline text-[#475569]">Duration: </dt>
                                  <dd className="inline font-semibold">{duration}</dd>
                                </div>
                              </dl>
                            );
                          })()}

                        {event.note && (
                          <p className="mt-2.5 border-t border-[#FCE9F2] pt-2 text-xs text-[#0F172A]">
                            {event.note}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
