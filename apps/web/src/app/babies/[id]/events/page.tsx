'use client';

import React, { Suspense, useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Header from '../../../../components/Header';
import FeedFormModal from '../../../../components/FeedFormModal';
import DiaperFormModal from '../../../../components/DiaperFormModal';
import QuickLogActions from '../../../../components/QuickLogActions';
import { apiFetch, getErrorMessage } from '../../../../lib/api';
import { formatSleepDuration } from '../../../../lib/format-duration';
import {
  EventTimelineResponse,
  EventType,
  BabyResponse,
  TimelineEventResponse,
  FeedResponse,
  DiaperResponse,
} from '@baby-tracker/shared-types';
import {
  Baby,
  ArrowLeft,
  Clock,
  Loader2,
  Pencil,
  Trash2,
  Droplets,
  Activity,
  Moon,
  Pill,
  TrendingUp,
  Syringe,
  Filter,
  Search,
} from 'lucide-react';

function BabyEventsContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const babyId = params?.id as string;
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
  // Event Form state (Create & Edit)
  const [showLogModal, setShowLogModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TimelineEventResponse | null>(null);
  const [newType, setNewType] = useState<EventType>(EventType.FEED);
  const [newOccurredAt, setNewOccurredAt] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newWeight, setNewWeight] = useState('');
  const [newHeight, setNewHeight] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchBabyAndEvents = useCallback(
    async (cursor?: string, append = false) => {
      if (!babyId) return;
      try {
        if (append) setLoadingMore(true);
        else setLoading(true);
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
      } catch (error: unknown) {
        setError(getErrorMessage(error, 'Failed to load events timeline'));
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

  // Default occurredAt timestamp for datetime-local input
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

    if (type === EventType.FEED) {
      setShowFeedModal(true);
      return;
    }
    if (type === EventType.DIAPER) {
      setShowDiaperModal(true);
      return;
    }
    if (type) setNewType(type);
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
        router.replace(`/babies/${babyId}/events`, { scroll: false });
      }
    }
  }, [babyId, handleOpenModal, router, searchParams]);

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedWeight = newWeight.trim() ? parseFloat(newWeight) : null;
    const parsedHeight = newHeight.trim() ? parseFloat(newHeight) : null;

    if (newType === EventType.GROWTH) {
      const hasValidWeight =
        parsedWeight !== null && !Number.isNaN(parsedWeight) && parsedWeight > 0;
      const hasValidHeight =
        parsedHeight === null || (!Number.isNaN(parsedHeight) && parsedHeight > 0);
      if (!hasValidWeight) {
        alert('Please enter a valid weight (kg) greater than 0.');
        return;
      }
      if (!hasValidHeight) {
        alert('Height (cm) must be greater than 0 if provided.');
        return;
      }
    }

    if (newType === EventType.SLEEP) {
      if (!newEndTime.trim()) {
        alert('Please enter a wake up time.');
        return;
      }
      if (new Date(newEndTime).getTime() <= new Date(newOccurredAt).getTime()) {
        alert('Wake up time must be after sleep start time.');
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
    } catch (error: unknown) {
      alert(
        getErrorMessage(error, editingEvent ? 'Failed to update event' : 'Failed to create event'),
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
    } catch (error: unknown) {
      alert(getErrorMessage(error, 'Failed to delete event'));
    }
  };

  const getEventIcon = (type: EventType) => {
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
        return <TrendingUp className="h-4 w-4 text-blue-500" />;
      case EventType.VACCINE:
        return <Syringe className="h-4 w-4 text-pink-500" />;
      default:
        return <Baby className="h-4 w-4 text-neutral-500" />;
    }
  };

  const getEventBadgeColor = (type: EventType) => {
    switch (type) {
      case EventType.FEED:
        return 'bg-orange-50 text-orange-600 dark:bg-orange-950/30 dark:text-orange-400 border-orange-200/50';
      case EventType.DIAPER:
        return 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200/50';
      case EventType.SLEEP:
        return 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400 border-indigo-200/50';
      case EventType.MEDICINE:
        return 'bg-purple-50 text-purple-600 dark:bg-purple-950/30 dark:text-purple-400 border-purple-200/50';
      case EventType.GROWTH:
        return 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400 border-blue-200/50';
      case EventType.VACCINE:
        return 'bg-pink-50 text-pink-600 dark:bg-pink-950/30 dark:text-pink-400 border-pink-200/50';
      default:
        return 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300';
    }
  };

  const formatLabel = (value: string) => value.replaceAll('_', ' ').toLowerCase();

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans pb-28 md:pb-12">
      <Header />

      <main className="max-w-4xl mx-auto px-4 py-8 md:px-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center space-x-2 text-sm text-neutral-500 mb-6">
          <Link
            href="/babies"
            className="hover:text-neutral-800 dark:hover:text-neutral-300 transition-colors flex items-center space-x-1"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Babies</span>
          </Link>

          <span>/</span>
          {baby && (
            <Link
              href={`/babies/${babyId}`}
              className="hover:text-neutral-800 dark:hover:text-neutral-300 transition-colors font-medium text-neutral-700 dark:text-neutral-200"
            >
              {baby.name}
            </Link>
          )}
          <span>/</span>
          <span className="font-semibold text-neutral-800 dark:text-white">Events Timeline</span>
        </div>

        {/* Page Header Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 pb-6 border-b border-[var(--border)] gap-4">
          <div className="flex items-center space-x-4">
            <div className="bg-[var(--primary)] text-white p-3 rounded-2xl shadow-md shadow-orange-500/20">
              <Baby className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-neutral-800 dark:text-white">
                {baby ? `${baby.name}'s Timeline` : 'Activity Timeline'}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                Log and monitor feeding, diaper changes, sleep, and health events.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/babies/${babyId}/vaccines`}
              className="inline-flex items-center justify-center space-x-2 rounded-2xl border border-pink-200 bg-pink-50 px-4 py-2.5 text-sm font-medium text-pink-600 transition-colors hover:bg-pink-100 dark:border-pink-900/50 dark:bg-pink-950/30 dark:text-pink-400 dark:hover:bg-pink-950/50"
            >
              <Syringe className="h-4 w-4" />
              <span>Vaccine Timeline</span>
            </Link>
            {/* <button
              onClick={() => handleOpenModal()}
              className="inline-flex items-center justify-center space-x-2 bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white px-4 py-2.5 rounded-2xl font-medium shadow-md shadow-orange-500/20 transition-all transform hover:-translate-y-0.5"
            >
              <Plus className="h-5 w-5" />
              <span>Log Event</span>
            </button> */}
          </div>
        </div>

        {error && (
          <div className="p-4 mb-6 bg-red-50 border border-red-100 rounded-2xl text-red-600 text-sm">
            {error}
          </div>
        )}

        {/* Quick Log Bar & Filters */}
        <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm mb-8 space-y-0 md:space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="hidden md:block text-xs font-semibold text-neutral-500 uppercase tracking-wider">
              Quick Log Activity
            </h3>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:space-x-2">
              <label className="flex items-center rounded-xl border border-[var(--border)] px-2.5 py-1 text-xs">
                <Search className="mr-1.5 h-3.5 w-3.5 text-neutral-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search notes"
                  className="w-28 bg-transparent outline-none sm:w-36"
                />
              </label>
              <Filter className="h-3.5 w-3.5 text-neutral-400" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="bg-transparent text-xs border border-[var(--border)] rounded-xl px-2.5 py-1 text-neutral-700 dark:text-neutral-300 focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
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

          <div className="hidden md:block">
            <QuickLogActions onSelect={handleOpenModal} />
          </div>
        </div>

        {/* Timeline Events List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
            <p className="text-xs text-neutral-500 mt-2">Loading timeline events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-16 bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-8">
            <div className="inline-flex bg-orange-50 dark:bg-orange-950/20 text-[var(--primary)] p-4 rounded-3xl mb-3">
              <Clock className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-bold text-neutral-800 dark:text-white">
              No events logged yet
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">
              Start tracking baby activities by clicking the "Log Event" button above.
            </p>
          </div>
        ) : (
          <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 shadow-sm">
            <h3 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-6">
              Events Activity Log ({events.length})
            </h3>

            <div className="relative border-l border-[var(--border)] ml-3 pl-6 space-y-6">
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
                  <div key={event.id} className="relative group">
                    {isNewDate && (
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                        {dateLabel}
                      </p>
                    )}
                    {/* Timeline Node Dot */}
                    <div className="absolute -left-[33px] top-1 p-1.5 rounded-full border border-[var(--background)] bg-[var(--card-bg)] shadow-sm">
                      {getEventIcon(event.type)}
                    </div>

                    {/* Event Item Box */}
                    <div className="bg-neutral-50/50 dark:bg-neutral-900/20 border border-[var(--border)] rounded-2xl p-4 hover:border-[var(--primary)]/40 transition">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getEventBadgeColor(
                              event.type,
                            )}`}
                          >
                            {event.type}
                          </span>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className="flex items-center text-xs text-neutral-400">
                            <Clock className="h-3.5 w-3.5 mr-1" />
                            {new Date(event.occurredAt).toLocaleString([], {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleEditEvent(event)}
                            className="text-neutral-400 hover:text-[var(--primary)] p-1 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-950/20 transition-colors"
                            title="Edit Event Log"
                            aria-label="Edit Event Log"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteEvent(event.id)}
                            className="text-neutral-400 hover:text-red-500 p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                            title="Delete Event Log"
                            aria-label="Delete Event Log"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {event.feed && (
                        <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-[var(--border)] pt-2 text-xs text-neutral-600 dark:text-neutral-300 sm:grid-cols-2">
                          <div>
                            <dt className="inline text-neutral-400">Feed category: </dt>
                            <dd className="inline font-medium">
                              {formatLabel(event.feed.feedType)}
                            </dd>
                          </div>
                          {event.feed.preparedVolume !== null && (
                            <div>
                              <dt className="inline text-neutral-400">Prepared: </dt>
                              <dd className="inline font-medium">{event.feed.preparedVolume} ml</dd>
                            </div>
                          )}
                          {event.feed.consumedVolume !== null && (
                            <div>
                              <dt className="inline text-neutral-400">Consumed: </dt>
                              <dd className="inline font-medium">{event.feed.consumedVolume} ml</dd>
                            </div>
                          )}
                          {(event.feed.leftDuration !== null ||
                            event.feed.rightDuration !== null) && (
                            <div>
                              <dt className="inline text-neutral-400">Duration: </dt>
                              <dd className="inline font-medium">
                                {event.feed.leftDuration ?? 0}m left ·{' '}
                                {event.feed.rightDuration ?? 0}m right
                              </dd>
                            </div>
                          )}
                          {event.feed.brand && (
                            <div>
                              <dt className="inline text-neutral-400">Brand: </dt>
                              <dd className="inline font-medium">{event.feed.brand}</dd>
                            </div>
                          )}
                          {event.feed.stage && (
                            <div>
                              <dt className="inline text-neutral-400">Stage: </dt>
                              <dd className="inline font-medium">{event.feed.stage}</dd>
                            </div>
                          )}
                        </dl>
                      )}

                      {event.diaper && (
                        <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-[var(--border)] pt-2 text-xs text-neutral-600 dark:text-neutral-300 sm:grid-cols-2">
                          <div>
                            <dt className="inline text-neutral-400">Diaper status: </dt>
                            <dd className="inline font-medium">
                              {formatLabel(event.diaper.status)}
                            </dd>
                          </div>
                          {event.diaper.poopColor && (
                            <div>
                              <dt className="inline text-neutral-400">Poop color: </dt>
                              <dd className="inline font-medium">
                                {formatLabel(event.diaper.poopColor)}
                              </dd>
                            </div>
                          )}
                          {event.diaper.poopConsistency && (
                            <div>
                              <dt className="inline text-neutral-400">Consistency: </dt>
                              <dd className="inline font-medium">
                                {formatLabel(event.diaper.poopConsistency)}
                              </dd>
                            </div>
                          )}
                          {event.diaper.poopAmount && (
                            <div>
                              <dt className="inline text-neutral-400">Amount: </dt>
                              <dd className="inline font-medium">
                                {formatLabel(event.diaper.poopAmount)}
                              </dd>
                            </div>
                          )}
                          {(event.diaper.hasBlood || event.diaper.hasMucus) && (
                            <div>
                              <dt className="inline text-neutral-400">Flags: </dt>
                              <dd className="inline font-medium">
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
                          <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-[var(--border)] pt-2 text-xs text-neutral-600 dark:text-neutral-300 sm:grid-cols-2">
                            {event.growth.weight !== null && (
                              <div>
                                <dt className="inline text-neutral-400">Weight: </dt>
                                <dd className="inline font-medium">{event.growth.weight} kg</dd>
                              </div>
                            )}
                            {event.growth.height !== null && (
                              <div>
                                <dt className="inline text-neutral-400">Height: </dt>
                                <dd className="inline font-medium">{event.growth.height} cm</dd>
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
                            <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 border-t border-[var(--border)] pt-2 text-xs text-neutral-600 dark:text-neutral-300 sm:grid-cols-2">
                              <div>
                                <dt className="inline text-neutral-400">Wake up: </dt>
                                <dd className="inline font-medium">
                                  {new Date(event.sleep.endTime).toLocaleString([], {
                                    dateStyle: 'short',
                                    timeStyle: 'short',
                                  })}
                                </dd>
                              </div>
                              <div>
                                <dt className="inline text-neutral-400">Duration: </dt>
                                <dd className="inline font-medium">{duration}</dd>
                              </div>
                            </dl>
                          );
                        })()}

                      {event.note && (
                        <p className="text-xs text-neutral-700 dark:text-neutral-300 mt-2.5 pt-2 border-t border-[var(--border)]">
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
                  className="w-full rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-50 dark:text-neutral-300 dark:hover:bg-neutral-900"
                >
                  {loadingMore ? 'Loading…' : 'Load more events'}
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Log / Edit Event Modal */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center pb-3 border-b border-[var(--border)]">
              <h3 className="text-xl font-bold text-neutral-800 dark:text-white">
                {editingEvent ? 'Edit Baby Activity' : 'Log Baby Activity'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowLogModal(false);
                  setEditingEvent(null);
                }}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Event Type
                </label>
                <select
                  value={newType}
                  disabled={Boolean(editingEvent)}
                  onChange={(e) => setNewType(e.target.value as EventType)}
                  className="w-full px-3 py-2 border border-[var(--border)] rounded-xl bg-transparent text-neutral-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm disabled:opacity-60"
                >
                  {Object.values(EventType).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {newType === EventType.GROWTH && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Weight (kg) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={newWeight}
                      onChange={(e) => setNewWeight(e.target.value)}
                      placeholder="e.g. 6.5"
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-xl bg-transparent text-neutral-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                      Height (cm)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={newHeight}
                      onChange={(e) => setNewHeight(e.target.value)}
                      placeholder="e.g. 62.5"
                      className="w-full px-3 py-2 border border-[var(--border)] rounded-xl bg-transparent text-neutral-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  {newType === EventType.SLEEP ? 'Sleep Start (Occurred At)' : 'Occurred At'}
                </label>
                <input
                  type="datetime-local"
                  required
                  value={newOccurredAt}
                  onChange={(e) => setNewOccurredAt(e.target.value)}
                  className="w-full px-3 py-2 border border-[var(--border)] rounded-xl bg-transparent text-neutral-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                />
              </div>

              {newType === EventType.SLEEP && (
                <div>
                  <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Wake Up (End Time) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full px-3 py-2 border border-[var(--border)] rounded-xl bg-transparent text-neutral-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Notes
                </label>
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  rows={3}
                  placeholder="Optional notes or details..."
                  className="w-full px-3 py-2 border border-[var(--border)] rounded-xl bg-transparent text-neutral-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowLogModal(false);
                    setEditingEvent(null);
                  }}
                  className="flex-1 py-2.5 px-4 border border-[var(--border)] rounded-xl text-sm font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl text-sm font-medium text-white bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 transition-colors shadow-md"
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
        <FeedFormModal
          babyId={babyId}
          initialFeed={editingFeed}
          onClose={() => {
            setShowFeedModal(false);
            setEditingFeed(null);
          }}
          onSuccess={() => fetchBabyAndEvents()}
        />
      )}

      {/* Dedicated Diaper Form Modal */}
      {showDiaperModal && (
        <DiaperFormModal
          babyId={babyId}
          initialDiaper={editingDiaper}
          onClose={() => {
            setShowDiaperModal(false);
            setEditingDiaper(null);
          }}
          onSuccess={() => fetchBabyAndEvents()}
        />
      )}
    </div>
  );
}

export default function BabyEventsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans pb-28 md:pb-12">
          <Header />
          <main className="max-w-4xl mx-auto px-4 py-8 md:px-8">
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
              <p className="text-xs text-neutral-500 mt-2">Loading timeline events...</p>
            </div>
          </main>
        </div>
      }
    >
      <BabyEventsContent />
    </Suspense>
  );
}
