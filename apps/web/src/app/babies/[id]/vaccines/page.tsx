'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Syringe,
} from 'lucide-react';
import {
  BabyResponse,
  EventResponse,
  EventTimelineResponse,
  EventType,
  TimelineEventResponse,
} from '@baby-tracker/shared-types';
import Header from '../../../../components/Header';
import VaccineConfirmModal from '../../../../components/VaccineConfirmModal';
import { apiFetch, getErrorMessage } from '../../../../lib/api';
import {
  VACCINE_PACKAGE_NOTES,
  VACCINE_PACKAGE_VALIDITY_MONTHS,
  VACCINE_SCHEDULE_ITEMS,
  VACCINE_SCHEDULE_MILESTONES,
  VaccineScheduleItem,
  addMonthsToDate,
  buildVaccineEventNote,
  extractVaccineKeyFromNote,
} from '../../../../lib/vaccine-schedule';

function formatDateVi(date: Date): string {
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatDateTimeVi(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function BabyVaccinesPage() {
  const params = useParams();
  const babyId = params?.id as string;

  const [baby, setBaby] = useState<BabyResponse | null>(null);
  const [vaccineEvents, setVaccineEvents] = useState<TimelineEventResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedItem, setSelectedItem] = useState<VaccineScheduleItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!babyId) return;
    setLoading(true);
    setError(null);

    try {
      const babyPromise = apiFetch<BabyResponse>(`/babies/${babyId}`);

      const allEvents: TimelineEventResponse[] = [];
      let cursor: string | null = null;

      do {
        const query = new URLSearchParams({
          type: EventType.VACCINE,
          limit: '100',
        });
        if (cursor) {
          query.set('cursor', cursor);
        }
        const page = await apiFetch<EventTimelineResponse>(
          `/babies/${babyId}/events?${query.toString()}`,
        );
        allEvents.push(...page.items);
        cursor = page.nextCursor;
      } while (cursor !== null);

      const babyData = await babyPromise;
      setBaby(babyData);
      setVaccineEvents(allEvents);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Không thể tải lịch tiêm chủng của bé.'));
    } finally {
      setLoading(false);
    }
  }, [babyId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const completedByKey = useMemo(() => {
    const map = new Map<string, TimelineEventResponse>();
    for (const event of vaccineEvents) {
      const key = extractVaccineKeyFromNote(event.note);
      if (key && !map.has(key)) {
        map.set(key, event);
      }
    }
    return map;
  }, [vaccineEvents]);

  const completedCount = useMemo(
    () => VACCINE_SCHEDULE_ITEMS.filter((item) => completedByKey.has(item.key)).length,
    [completedByKey],
  );

  const packageExpiryDate = useMemo(
    () => (baby?.birthday ? addMonthsToDate(baby.birthday, VACCINE_PACKAGE_VALIDITY_MONTHS) : null),
    [baby?.birthday],
  );

  const groupedMilestones = useMemo(
    () =>
      VACCINE_SCHEDULE_MILESTONES.map((months) => ({
        months,
        label: `Từ ${months} tháng`,
        recommendedDate: baby?.birthday ? addMonthsToDate(baby.birthday, months) : null,
        items: VACCINE_SCHEDULE_ITEMS.filter((item) => item.recommendedMonths === months),
      })),
    [baby?.birthday],
  );

  const handleCheckboxClick = (item: VaccineScheduleItem) => {
    if (completedByKey.has(item.key)) {
      return;
    }
    setSelectedItem(item);
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
    setSelectedItem(null);
    setModalError(null);
  };

  const handleConfirmVaccination = async (occurredAtIso: string, extraNote: string) => {
    if (!selectedItem || !babyId || submitting) return;

    setSubmitting(true);
    setModalError(null);

    try {
      const note = buildVaccineEventNote(selectedItem, extraNote);
      const created = await apiFetch<EventResponse>(`/babies/${babyId}/events`, {
        method: 'POST',
        body: JSON.stringify({
          type: EventType.VACCINE,
          occurredAt: occurredAtIso,
          note,
        }),
      });

      setVaccineEvents((prev) => [created, ...prev]);
      setIsModalOpen(false);
      setSelectedItem(null);
    } catch (err: unknown) {
      setModalError(getErrorMessage(err, 'Không thể ghi nhận mũi tiêm. Vui lòng thử lại.'));
    } finally {
      setSubmitting(false);
    }
  };

  const progressPercent = Math.round((completedCount / VACCINE_SCHEDULE_ITEMS.length) * 100);

  return (
    <div className="min-h-screen bg-[var(--background)] pb-28 md:pb-12 font-sans text-[var(--foreground)]">
      <Header />

      <main className="mx-auto max-w-4xl px-4 py-8 md:px-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2 text-sm text-neutral-500">
            <Link
              href="/babies"
              className="flex items-center space-x-1 transition-colors hover:text-neutral-800 dark:hover:text-neutral-300"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Babies</span>
            </Link>
            <span>/</span>
            {baby && (
              <>
                <Link
                  href={`/babies/${babyId}`}
                  className="font-medium text-neutral-700 transition-colors hover:text-neutral-800 dark:text-neutral-200 dark:hover:text-neutral-100"
                >
                  {baby.name}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="font-semibold text-neutral-800 dark:text-white">Vaccine Timeline</span>
          </div>

          <Link
            href={`/babies/${babyId}/events`}
            className="inline-flex items-center space-x-1.5 rounded-xl border border-[var(--border)] bg-[var(--card-bg)] px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] dark:text-neutral-200"
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Events Timeline</span>
          </Link>
        </div>

        {/* Page Header */}
        <div className="mb-6 rounded-3xl border border-[var(--border)] bg-[var(--card-bg)] p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center space-x-4">
              <div className="rounded-2xl bg-pink-500 p-3 text-white shadow-md shadow-pink-500/20">
                <Syringe className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-800 dark:text-white">
                  {baby ? `Lịch tiêm chủng của ${baby.name}` : 'Vaccine Timeline'}
                </h2>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  Gói Vacxin 0 - 24 tháng (Gói Toàn diện — Bệnh viện Hồng Ngọc)
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-neutral-50/70 px-4 py-2.5 text-right dark:bg-neutral-900/40">
              <p className="text-xs text-neutral-500">Tiến độ hoàn thành</p>
              <p className="text-lg font-bold text-[var(--primary)]">
                {completedCount}/{VACCINE_SCHEDULE_ITEMS.length} mục
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
              <div
                className="h-full rounded-full bg-pink-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <span className="inline-flex items-center space-x-1.5">
                <Calendar className="h-3.5 w-3.5 text-pink-500" />
                <span>
                  Ngày sinh:{' '}
                  <strong className="text-neutral-700 dark:text-neutral-200">
                    {baby?.birthday && !Number.isNaN(new Date(baby.birthday).getTime())
                      ? formatDateVi(new Date(baby.birthday))
                      : 'Chưa xác định'}
                  </strong>
                </span>
              </span>
              <span className="inline-flex items-center space-x-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span>
                  Thời hạn gói (30 tháng):{' '}
                  <strong className="text-neutral-700 dark:text-neutral-200">
                    {packageExpiryDate
                      ? formatDateVi(packageExpiryDate)
                      : '30 tháng kể từ ngày sinh'}
                  </strong>
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 sm:flex-row sm:items-center">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center space-x-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Thử lại</span>
            </button>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
            <p className="mt-3 text-xs text-neutral-500">Đang tải lịch tiêm chủng...</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Package Notes */}
            <section className="rounded-3xl border border-amber-200/80 bg-amber-50/60 p-5 dark:border-amber-900/40 dark:bg-amber-950/20">
              <div className="mb-2.5 flex items-center space-x-2 text-amber-800 dark:text-amber-300">
                <Info className="h-4 w-4 shrink-0" />
                <h3 className="text-sm font-bold">Lưu ý quan trọng của Gói Toàn diện</h3>
              </div>
              <ul className="list-disc space-y-1.5 pl-5 text-xs text-amber-900/90 dark:text-amber-200/90">
                {VACCINE_PACKAGE_NOTES.map((noteText) => (
                  <li key={noteText}>{noteText}</li>
                ))}
              </ul>
            </section>

            {/* Timeline Groups */}
            <div className="relative ml-3 space-y-10 border-l-2 border-[var(--border)] pl-6">
              {groupedMilestones.map((group) => {
                const groupCompleted = group.items.filter((item) =>
                  completedByKey.has(item.key),
                ).length;

                return (
                  <section key={group.months} className="relative">
                    <span className="absolute -left-[35px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[var(--background)] bg-pink-500 shadow-sm" />

                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-bold text-neutral-800 dark:text-white">
                          {group.label}
                        </h3>
                        {group.recommendedDate && (
                          <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            Dự kiến từ: {formatDateVi(group.recommendedDate)}
                          </p>
                        )}
                      </div>
                      <span className="rounded-full border border-[var(--border)] bg-[var(--card-bg)] px-3 py-1 text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                        {groupCompleted}/{group.items.length} mục đã tiêm
                      </span>
                    </div>

                    <div className="space-y-3">
                      {group.items.map((item) => {
                        const completedEvent = completedByKey.get(item.key);
                        const isCompleted = Boolean(completedEvent);

                        return (
                          <div
                            key={item.key}
                            className={`rounded-2xl border p-4 transition-all ${
                              isCompleted
                                ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/10'
                                : 'border-[var(--border)] bg-[var(--card-bg)] hover:border-[var(--primary)]/40'
                            }`}
                          >
                            <div className="flex items-start gap-3.5">
                              <div className="pt-0.5">
                                <input
                                  id={`vaccine-checkbox-${item.key}`}
                                  type="checkbox"
                                  checked={isCompleted}
                                  disabled={isCompleted}
                                  onChange={() => handleCheckboxClick(item)}
                                  aria-label={`Đánh dấu đã tiêm ${item.name}`}
                                  className="h-5 w-5 cursor-pointer rounded border-neutral-300 text-emerald-600 accent-emerald-600 focus:ring-2 focus:ring-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-75"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div>
                                    <span className="mr-2 inline-block rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-bold text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                                      #{item.stt}
                                    </span>
                                    <label
                                      htmlFor={`vaccine-checkbox-${item.key}`}
                                      className={`text-sm font-bold text-neutral-800 dark:text-white ${
                                        isCompleted ? 'cursor-default' : 'cursor-pointer'
                                      }`}
                                    >
                                      {item.name}
                                    </label>
                                  </div>

                                  {isCompleted && completedEvent && (
                                    <span className="inline-flex items-center space-x-1 rounded-full border border-emerald-200 bg-emerald-100/80 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      <span>
                                        Đã tiêm · {formatDateTimeVi(completedEvent.occurredAt)}
                                      </span>
                                    </span>
                                  )}
                                </div>

                                <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-300">
                                  <span className="font-medium text-neutral-500 dark:text-neutral-400">
                                    Phòng bệnh:{' '}
                                  </span>
                                  {item.diseases}
                                </p>

                                <div className="mt-2.5 flex flex-wrap gap-2 text-[11px]">
                                  <span className="rounded-lg bg-neutral-100 px-2 py-1 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                                    Nước SX: <strong>{item.origin}</strong>
                                  </span>
                                  <span className="rounded-lg bg-neutral-100 px-2 py-1 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                                    Số liều (Gói Toàn diện): <strong>{item.doses}</strong>
                                  </span>
                                  <span className="rounded-lg bg-pink-50 px-2 py-1 text-pink-700 dark:bg-pink-950/30 dark:text-pink-300">
                                    Khuyến cáo: <strong>{item.recommendedAgeText}</strong>
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <VaccineConfirmModal
        item={selectedItem}
        isOpen={isModalOpen}
        submitting={submitting}
        error={modalError}
        onClose={handleCloseModal}
        onConfirm={handleConfirmVaccination}
      />
    </div>
  );
}
