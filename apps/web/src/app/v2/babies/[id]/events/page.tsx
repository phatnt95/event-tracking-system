'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  Baby,
  Clock,
  Droplets,
  Filter,
  Loader2,
  Moon,
  Pencil,
  Pill,
  Plus,
  Search,
  Syringe,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  BabyResponse,
  DiaperResponse,
  EventTimelineResponse,
  EventType,
  FeedResponse,
  TimelineEventResponse,
} from '@baby-tracker/shared-types';
import { QUICK_LOG_ACTIONS } from '@/components/QuickLogActions';
import V2DiaperFormModal from '@/components/v2/V2DiaperFormModal';
import V2FeedFormModal from '@/components/v2/V2FeedFormModal';
import { apiFetch, getErrorMessage } from '@/lib/api';
import { formatSleepDuration } from '@/lib/format-duration';

function V2BabyEventsContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const babyId = typeof params?.id === 'string' ? params.id : '';
  const lastHandledTypeRef = useRef<string | null>(null);

  const [baby, setBaby] = useState<BabyResponse | null>(null);
  const [events, setEvents] = useState<TimelineEventResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Feed Modal state
  const [showFeedModal, setShowFeedModal] = useState(false);
  const [editingFeed, setEditingFeed] = useState<FeedResponse | null>(null);
  // Diaper Modal state
  const [showDiaperModal, setShowDiaperModal] = useState(false);
  const [editingDiaper, setEditingDiaper] = useState<DiaperResponse | null>(null);
  // General Event Form state (Create & Edit)
  const [showLogModal, setShowLogModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TimelineEventResponse | null>(null);
  const [newType, setNewType] = useState<EventType>(EventType.SLEEP);
  const [newOccurredAt, setNewOccurredAt] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newWeight, setNewWeight] = useState('');
  const [newHeight, setNewHeight] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const fetchBabyAndEvents = useCallback(
    async (cursor?: string, append = false) => {
      if (!babyId) return;
      try {
        if (append) setLoadingMore(true);
        else setLoading(true);
        setError('');
        const query = new URLSearchParams({ limit: '20' });
        if (filterType !== 'ALL') query.set('type', filterType);
        if (search.trim()) query.set('search', search.trim());
        if (cursor) query.set('cursor', cursor);
        const [babyData, eventsData] = await Promise.all([
          apiFetch<BabyResponse>(`/babies/${babyId}`),
          apiFetch<EventTimelineResponse>(`/babies/${babyId}/events?${query.toString()}`),
        ]);
        setBaby(babyData);
        setEvents((current) => (append ? [...current, ...eventsData.items] : eventsData.items));
        setNextCursor(eventsData.nextCursor);
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to load events timeline'));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [babyId, filterType, search],
  );

  useEffect(() => {
    void fetchBabyAndEvents();
  }, [fetchBabyAndEvents]);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !nextCursor || loadingMore || loading) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void fetchBabyAndEvents(nextCursor, true);
        }
      },
      { rootMargin: '160px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchBabyAndEvents, loading, loadingMore, nextCursor]);

  const getNowLocal = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
  };

  const toLocalDateTimeInput = (isoString: string) => {
    const date = new Date(isoString);
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
  };

  const handleOpenModal = useCallback((type?: EventType) => {
    setEditingFeed(null);
    setEditingDiaper(null);
    setEditingEvent(null);
    setNewWeight('');
    setNewHeight('');
    setModalError('');

    if (type === EventType.FEED) {
      setShowFeedModal(true);
      return;
    }
    if (type === EventType.DIAPER) {
      setShowDiaperModal(true);
      return;
    }
    if (type) {
      setNewType(type);
    } else {
      setNewType(EventType.SLEEP);
    }
    setNewOccurredAt(getNowLocal());
    setNewEndTime('');
    setNewNote('');
    setShowLogModal(true);
  }, []);

  const handleEditEvent = (event: TimelineEventResponse) => {
    if (event.type === EventType.FEED && event.feed) {
      setEditingFeed({
        id: event.id,
        eventId: event.id,
        babyId: event.babyId,
        type: event.type,
        occurredAt: event.occurredAt,
        note: event.note,
        createdBy: event.createdBy,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
        feedType: event.feed.feedType,
        leftDuration: event.feed.leftDuration,
        rightDuration: event.feed.rightDuration,
        preparedVolume: event.feed.preparedVolume,
        consumedVolume: event.feed.consumedVolume,
        brand: event.feed.brand,
        stage: event.feed.stage,
      });
      setShowFeedModal(true);
      return;
    }

    if (event.type === EventType.DIAPER && event.diaper) {
      setEditingDiaper({
        id: event.id,
        eventId: event.id,
        babyId: event.babyId,
        type: event.type,
        occurredAt: event.occurredAt,
        note: event.note,
        createdBy: event.createdBy,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
        status: event.diaper.status,
        poopColor: event.diaper.poopColor,
        poopConsistency: event.diaper.poopConsistency,
        poopAmount: event.diaper.poopAmount,
        hasBlood: event.diaper.hasBlood,
        hasMucus: event.diaper.hasMucus,
      });
      setShowDiaperModal(true);
      return;
    }

    setEditingEvent(event);
    setNewType(event.type);
    setNewOccurredAt(toLocalDateTimeInput(event.occurredAt));
    setNewEndTime(event.sleep?.endTime ? toLocalDateTimeInput(event.sleep.endTime) : '');
    setNewNote(event.note || '');
    setNewWeight(
      event.growth?.weight !== null && event.growth?.weight !== undefined
        ? String(event.growth.weight)
        : '',
    );
    setNewHeight(
      event.growth?.height !== null && event.growth?.height !== undefined
        ? String(event.growth.height)
        : '',
    );
    setModalError('');
    setShowLogModal(true);
  };

  useEffect(() => {
    const typeParam = searchParams.get('type');
    if (!typeParam) {
      lastHandledTypeRef.current = null;
      return;
    }
    if (lastHandledTypeRef.current === typeParam) return;
    if (Object.values(EventType).includes(typeParam as EventType)) {
      lastHandledTypeRef.current = typeParam;
      handleOpenModal(typeParam as EventType);
      if (babyId) {
        router.replace(`/v2/babies/${babyId}/events`, { scroll: false });
      }
    }
  }, [babyId, handleOpenModal, router, searchParams]);

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');

    const parsedWeight = newWeight.trim() ? parseFloat(newWeight) : null;
    const parsedHeight = newHeight.trim() ? parseFloat(newHeight) : null;

    if (newType === EventType.GROWTH) {
      const hasValidWeight =
        parsedWeight !== null && !Number.isNaN(parsedWeight) && parsedWeight > 0;
      const hasValidHeight =
        parsedHeight === null || (!Number.isNaN(parsedHeight) && parsedHeight > 0);
      if (!hasValidWeight) {
        setModalError('Please enter a valid weight (kg) greater than 0.');
        return;
      }
      if (!hasValidHeight) {
        setModalError('Height (cm) must be greater than 0 if provided.');
        return;
      }
    }

    if (newType === EventType.SLEEP) {
      if (!newEndTime.trim()) {
        setModalError('Please enter a wake up time.');
        return;
      }
      if (new Date(newEndTime).getTime() <= new Date(newOccurredAt).getTime()) {
        setModalError('Wake up time must be after sleep start time.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (editingEvent) {
        await apiFetch(`/babies/${babyId}/events/${editingEvent.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            occurredAt: new Date(newOccurredAt).toISOString(),
            note: newNote,
            ...(newType === EventType.GROWTH
              ? {
                  weight: parsedWeight,
                  height: parsedHeight,
                }
              : {}),
            ...(newType === EventType.SLEEP
              ? {
                  endTime: new Date(newEndTime).toISOString(),
                }
              : {}),
          }),
        });
      } else {
        await apiFetch(`/babies/${babyId}/events`, {
          method: 'POST',
          body: JSON.stringify({
            type: newType,
            occurredAt: new Date(newOccurredAt).toISOString(),
            note: newNote,
            ...(newType === EventType.GROWTH
              ? {
                  ...(parsedWeight !== null ? { weight: parsedWeight } : {}),
                  ...(parsedHeight !== null ? { height: parsedHeight } : {}),
                }
              : {}),
            ...(newType === EventType.SLEEP
              ? {
                  endTime: new Date(newEndTime).toISOString(),
                }
              : {}),
          }),
        });
      }
      setShowLogModal(false);
      setEditingEvent(null);
      void fetchBabyAndEvents();
    } catch (err: unknown) {
      setModalError(
        getErrorMessage(err, editingEvent ? 'Failed to update event' : 'Failed to create event'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event log?')) return;
    try {
      await apiFetch(`/babies/${babyId}/events/${eventId}`, {
        method: 'DELETE',
      });
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to delete event'));
    }
  };

  const getEventIcon = (type: EventType) => {
    switch (type) {
      case EventType.FEED:
        return <Droplets className="h-4 w-4 text-[#EA580C]" />;
      case EventType.DIAPER:
        return <Activity className="h-4 w-4 text-[#059669]" />;
      case EventType.SLEEP:
        return <Moon className="h-4 w-4 text-[#4F46E5]" />;
      case EventType.MEDICINE:
        return <Pill className="h-4 w-4 text-[#9333EA]" />;
      case EventType.GROWTH:
        return <TrendingUp className="h-4 w-4 text-[#0284C7]" />;
      case EventType.VACCINE:
        return <Syringe className="h-4 w-4 text-[#EC4899]" />;
      default:
        return <Baby className="h-4 w-4 text-[#475569]" />;
    }
  };

  const getEventBadgeColor = (type: EventType) => {
    switch (type) {
      case EventType.FEED:
        return 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]';
      case EventType.DIAPER:
        return 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]';
      case EventType.SLEEP:
        return 'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE]';
      case EventType.MEDICINE:
        return 'bg-[#FAF5FF] text-[#7E22CE] border-[#E9D5FF]';
      case EventType.GROWTH:
        return 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]';
      case EventType.VACCINE:
        return 'bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]';
      default:
        return 'bg-slate-100 text-[#475569] border-slate-200';
    }
  };

  const formatLabel = (value: string) => value.replaceAll('_', ' ').toLowerCase();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 md:px-8">
      {/* Navigation Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-[#475569]">
        <Link
          href="/v2/babies"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-1.5 py-0.5 font-bold transition-colors hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Babies</span>
        </Link>

        <span>/</span>
        {baby && (
          <>
            <Link
              href={`/v2/babies/${babyId}`}
              className="cursor-pointer rounded-lg px-1.5 py-0.5 font-bold text-[#0F172A] transition-colors hover:text-[#EC4899] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            >
              {baby.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="font-extrabold text-[#0F172A]">Events Timeline</span>
      </div>

      {/* Page Header */}
      <div className="clay-card mb-6 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FBCFE8] bg-[#EC4899] text-white shadow-md shadow-pink-500/20">
              <Baby className="h-7 w-7" />
            </div>
            <div>
              <h1 className="v2-display text-2xl font-bold tracking-tight text-[#0F172A] md:text-3xl">
                {baby ? `${baby.name}'s Timeline` : 'Activity Timeline'}
              </h1>
              <p className="mt-1 text-xs font-medium text-[#475569]">
                Log and monitor feeding, diaper changes, sleep, and health events.
              </p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl border-2 border-red-200 bg-red-50 p-4 text-sm font-semibold text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Quick Log Bar & Filters */}
      <div className="clay-card mb-8 space-y-0 p-5 md:space-y-4 md:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="hidden text-xs font-extrabold uppercase tracking-wider text-[#475569] md:block">
            Quick Log Activity
          </h2>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <label className="clay-input flex items-center px-3 py-2 text-xs">
              <Search className="mr-2 h-3.5 w-3.5 shrink-0 text-[#475569]" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search notes"
                className="w-full bg-transparent text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none sm:w-40"
              />
            </label>

            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 shrink-0 text-[#475569]" />
              <select
                aria-label="Filter by event type"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="clay-input w-full cursor-pointer px-3 py-2 text-xs font-semibold text-[#0F172A] sm:w-auto"
              >
                <option value="ALL">All Event Types</option>
                {Object.values(EventType).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="hidden md:block">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {QUICK_LOG_ACTIONS.map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => handleOpenModal(item.type)}
                className="clay-card-soft group flex cursor-pointer flex-col items-center justify-center p-3 transition-all hover:border-[#EC4899] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
              >
                <item.icon
                  className={`mb-1.5 h-5 w-5 ${item.color} transition-transform group-hover:scale-110`}
                />
                <span className="text-[11px] font-bold text-[#0F172A]">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Timeline Events List */}
      {loading ? (
        <div className="clay-card flex flex-col items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-[#EC4899]" />
          <p className="mt-2.5 text-xs font-semibold text-[#475569]">Loading timeline events...</p>
        </div>
      ) : events.length === 0 ? (
        <div className="clay-card p-8 text-center">
          <div className="mb-3 inline-flex rounded-3xl border-2 border-[#FBCFE8] bg-[#FDF2F8] p-4 text-[#EC4899]">
            <Clock className="h-8 w-8" />
          </div>
          <h3 className="v2-display text-lg font-bold text-[#0F172A]">No events logged yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs font-medium text-[#475569]">
            Start tracking baby activities by logging an event now.
          </p>
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="clay-button mt-5 inline-flex cursor-pointer items-center gap-2 px-5 py-2.5 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
          >
            <Plus className="h-4 w-4" />
            <span>Log Activity</span>
          </button>
        </div>
      ) : (
        <div className="clay-card p-6">
          <h2 className="mb-6 text-xs font-extrabold uppercase tracking-wider text-[#475569]">
            Events Activity Log ({events.length})
          </h2>

          <div className="relative ml-3 space-y-6 border-l-2 border-[#FBCFE8] pl-6">
            {events.map((event, index) => {
              const previous = events[index - 1];
              const dateLabel = new Date(event.occurredAt).toLocaleDateString([], {
                weekday: 'long',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              const isNewDate =
                !previous ||
                new Date(previous.occurredAt).toDateString() !==
                  new Date(event.occurredAt).toDateString();

              return (
                <div key={event.id} className="group relative">
                  {isNewDate && (
                    <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#475569]">
                      {dateLabel}
                    </p>
                  )}

                  {/* Timeline Node Dot */}
                  <div className="absolute -left-[35px] top-1 rounded-full border-2 border-[#FBCFE8] bg-white p-1.5 shadow-sm">
                    {getEventIcon(event.type)}
                  </div>

                  {/* Event Item Card */}
                  <div className="clay-card-soft p-4 transition-colors hover:border-[#FBCFE8]">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${getEventBadgeColor(
                            event.type,
                          )}`}
                        >
                          {event.type}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="flex items-center text-xs font-semibold text-[#475569]">
                          <Clock className="mr-1 h-3.5 w-3.5" />
                          {new Date(event.occurredAt).toLocaleString([], {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleEditEvent(event)}
                          className="cursor-pointer rounded-xl p-1.5 text-[#475569] transition-colors hover:bg-[#FDF2F8] hover:text-[#EC4899] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                          title="Edit Event Log"
                          aria-label="Edit Event Log"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDeleteEvent(event.id)}
                          className="cursor-pointer rounded-xl p-1.5 text-[#475569] transition-colors hover:bg-red-50 hover:text-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                          title="Delete Event Log"
                          aria-label="Delete Event Log"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {event.feed && (
                      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t-2 border-[#FCE9F2] pt-2.5 text-xs text-[#0F172A] sm:grid-cols-2">
                        <div>
                          <dt className="inline font-semibold text-[#475569]">Feed category: </dt>
                          <dd className="inline font-bold">{formatLabel(event.feed.feedType)}</dd>
                        </div>
                        {event.feed.preparedVolume !== null && (
                          <div>
                            <dt className="inline font-semibold text-[#475569]">Prepared: </dt>
                            <dd className="inline font-bold">{event.feed.preparedVolume} ml</dd>
                          </div>
                        )}
                        {event.feed.consumedVolume !== null && (
                          <div>
                            <dt className="inline font-semibold text-[#475569]">Consumed: </dt>
                            <dd className="inline font-bold">{event.feed.consumedVolume} ml</dd>
                          </div>
                        )}
                        {(event.feed.leftDuration !== null ||
                          event.feed.rightDuration !== null) && (
                          <div>
                            <dt className="inline font-semibold text-[#475569]">Duration: </dt>
                            <dd className="inline font-bold">
                              {event.feed.leftDuration ?? 0}m left · {event.feed.rightDuration ?? 0}
                              m right
                            </dd>
                          </div>
                        )}
                        {event.feed.brand && (
                          <div>
                            <dt className="inline font-semibold text-[#475569]">Brand: </dt>
                            <dd className="inline font-bold">{event.feed.brand}</dd>
                          </div>
                        )}
                        {event.feed.stage && (
                          <div>
                            <dt className="inline font-semibold text-[#475569]">Stage: </dt>
                            <dd className="inline font-bold">{event.feed.stage}</dd>
                          </div>
                        )}
                      </dl>
                    )}

                    {event.diaper && (
                      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t-2 border-[#FCE9F2] pt-2.5 text-xs text-[#0F172A] sm:grid-cols-2">
                        <div>
                          <dt className="inline font-semibold text-[#475569]">Diaper status: </dt>
                          <dd className="inline font-bold">{formatLabel(event.diaper.status)}</dd>
                        </div>
                        {event.diaper.poopColor && (
                          <div>
                            <dt className="inline font-semibold text-[#475569]">Poop color: </dt>
                            <dd className="inline font-bold">
                              {formatLabel(event.diaper.poopColor)}
                            </dd>
                          </div>
                        )}
                        {event.diaper.poopConsistency && (
                          <div>
                            <dt className="inline font-semibold text-[#475569]">Consistency: </dt>
                            <dd className="inline font-bold">
                              {formatLabel(event.diaper.poopConsistency)}
                            </dd>
                          </div>
                        )}
                        {event.diaper.poopAmount && (
                          <div>
                            <dt className="inline font-semibold text-[#475569]">Amount: </dt>
                            <dd className="inline font-bold">
                              {formatLabel(event.diaper.poopAmount)}
                            </dd>
                          </div>
                        )}
                        {(event.diaper.hasBlood || event.diaper.hasMucus) && (
                          <div>
                            <dt className="inline font-semibold text-[#475569]">Flags: </dt>
                            <dd className="inline font-bold text-[#DC2626]">
                              {[
                                event.diaper.hasBlood ? 'Blood' : null,
                                event.diaper.hasMucus ? 'Mucus' : null,
                              ]
                                .filter(Boolean)
                                .join(', ')}
                            </dd>
                          </div>
                        )}
                      </dl>
                    )}

                    {event.growth &&
                      (event.growth.weight !== null || event.growth.height !== null) && (
                        <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t-2 border-[#FCE9F2] pt-2.5 text-xs text-[#0F172A] sm:grid-cols-2">
                          {event.growth.weight !== null && (
                            <div>
                              <dt className="inline font-semibold text-[#475569]">Weight: </dt>
                              <dd className="inline font-bold">{event.growth.weight} kg</dd>
                            </div>
                          )}
                          {event.growth.height !== null && (
                            <div>
                              <dt className="inline font-semibold text-[#475569]">Height: </dt>
                              <dd className="inline font-bold">{event.growth.height} cm</dd>
                            </div>
                          )}
                        </dl>
                      )}

                    {event.sleep &&
                      (() => {
                        const duration = formatSleepDuration(event.occurredAt, event.sleep.endTime);
                        if (!duration) return null;
                        return (
                          <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t-2 border-[#FCE9F2] pt-2.5 text-xs text-[#0F172A] sm:grid-cols-2">
                            <div>
                              <dt className="inline font-semibold text-[#475569]">Wake up: </dt>
                              <dd className="inline font-bold">
                                {new Date(event.sleep.endTime).toLocaleString([], {
                                  dateStyle: 'short',
                                  timeStyle: 'short',
                                })}
                              </dd>
                            </div>
                            <div>
                              <dt className="inline font-semibold text-[#475569]">Duration: </dt>
                              <dd className="inline font-bold">{duration}</dd>
                            </div>
                          </dl>
                        );
                      })()}

                    {event.note && (
                      <p className="mt-2.5 border-t-2 border-[#FCE9F2] pt-2.5 text-xs font-medium text-[#475569]">
                        {event.note}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {nextCursor && (
            <div ref={loadMoreRef} className="mt-6 text-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void fetchBabyAndEvents(nextCursor, true)}
                className="clay-card-soft w-full cursor-pointer px-4 py-2.5 text-sm font-bold text-[#0F172A] transition-colors hover:border-[#EC4899] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
              >
                {loadingMore ? 'Loading…' : 'Load more events'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* General Log / Edit Event Modal */}
      {showLogModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="v2-event-modal-title"
        >
          <div className="clay-card max-h-[90vh] w-full max-w-md space-y-6 overflow-y-auto p-6 md:p-8">
            <div className="flex items-center justify-between border-b-2 border-[#FCE9F2] pb-3.5">
              <h3 id="v2-event-modal-title" className="v2-display text-xl font-bold text-[#0F172A]">
                {editingEvent ? 'Edit Baby Activity' : 'Log Baby Activity'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowLogModal(false);
                  setEditingEvent(null);
                  setModalError('');
                }}
                aria-label="Close activity modal"
                className="cursor-pointer rounded-xl p-1.5 text-[#475569] transition-colors hover:bg-[#FDF2F8] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-5">
              {modalError && (
                <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-3 text-sm font-semibold text-[#DC2626]">
                  {modalError}
                </div>
              )}

              <div>
                <label
                  htmlFor="v2-event-type"
                  className="mb-1.5 block text-sm font-bold text-[#0F172A]"
                >
                  Event Type
                </label>
                <select
                  id="v2-event-type"
                  value={newType}
                  disabled={Boolean(editingEvent)}
                  onChange={(e) => {
                    const selected = e.target.value as EventType;
                    if (!editingEvent && selected === EventType.FEED) {
                      setShowLogModal(false);
                      setShowFeedModal(true);
                      return;
                    }
                    if (!editingEvent && selected === EventType.DIAPER) {
                      setShowLogModal(false);
                      setShowDiaperModal(true);
                      return;
                    }
                    setNewType(selected);
                    setModalError('');
                  }}
                  className="clay-input w-full cursor-pointer px-3.5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {Object.values(EventType).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {newType === EventType.GROWTH && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="v2-event-weight"
                      className="mb-1.5 block text-sm font-bold text-[#0F172A]"
                    >
                      Weight (kg) <span className="text-[#DC2626]">*</span>
                    </label>
                    <input
                      id="v2-event-weight"
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={newWeight}
                      onChange={(e) => setNewWeight(e.target.value)}
                      placeholder="e.g. 6.5"
                      className="clay-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="v2-event-height"
                      className="mb-1.5 block text-sm font-bold text-[#0F172A]"
                    >
                      Height (cm)
                    </label>
                    <input
                      id="v2-event-height"
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={newHeight}
                      onChange={(e) => setNewHeight(e.target.value)}
                      placeholder="e.g. 62.5"
                      className="clay-input w-full px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="v2-event-occurred-at"
                  className="mb-1.5 block text-sm font-bold text-[#0F172A]"
                >
                  {newType === EventType.SLEEP ? 'Sleep Start (Occurred At)' : 'Occurred At'}
                </label>
                <input
                  id="v2-event-occurred-at"
                  type="datetime-local"
                  required
                  value={newOccurredAt}
                  onChange={(e) => setNewOccurredAt(e.target.value)}
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              {newType === EventType.SLEEP && (
                <div>
                  <label
                    htmlFor="v2-event-end-time"
                    className="mb-1.5 block text-sm font-bold text-[#0F172A]"
                  >
                    Wake Up (End Time) <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="v2-event-end-time"
                    type="datetime-local"
                    required
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="clay-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="v2-event-note"
                  className="mb-1.5 block text-sm font-bold text-[#0F172A]"
                >
                  Notes
                </label>
                <textarea
                  id="v2-event-note"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  rows={3}
                  placeholder="Optional notes or details..."
                  className="clay-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowLogModal(false);
                    setEditingEvent(null);
                    setModalError('');
                  }}
                  className="clay-card-soft flex-1 cursor-pointer px-4 py-2.5 text-sm font-bold text-[#475569] transition-colors hover:border-[#FBCFE8] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="clay-button flex flex-1 cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>{editingEvent ? 'Update Log' : 'Save Log'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated Feed Form Modal */}
      {showFeedModal && (
        <V2FeedFormModal
          babyId={babyId}
          initialFeed={editingFeed}
          onClose={() => {
            setShowFeedModal(false);
            setEditingFeed(null);
          }}
          onSuccess={() => void fetchBabyAndEvents()}
        />
      )}

      {/* Dedicated Diaper Form Modal */}
      {showDiaperModal && (
        <V2DiaperFormModal
          babyId={babyId}
          initialDiaper={editingDiaper}
          onClose={() => {
            setShowDiaperModal(false);
            setEditingDiaper(null);
          }}
          onSuccess={() => void fetchBabyAndEvents()}
        />
      )}
    </main>
  );
}

export default function V2BabyEventsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-8 md:px-8">
          <div className="clay-card flex flex-col items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-[#EC4899]" />
            <p className="mt-2.5 text-xs font-semibold text-[#475569]">
              Loading timeline events...
            </p>
          </div>
        </main>
      }
    >
      <V2BabyEventsContent />
    </Suspense>
  );
}
