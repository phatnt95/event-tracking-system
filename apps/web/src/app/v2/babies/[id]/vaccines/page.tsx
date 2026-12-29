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
import V2VaccineConfirmModal from '@/components/v2/V2VaccineConfirmModal';
import { apiFetch, getErrorMessage } from '@/lib/api';
import {
  VACCINE_PACKAGE_NOTES,
  VACCINE_PACKAGE_VALIDITY_MONTHS,
  VACCINE_SCHEDULE_ITEMS,
  VACCINE_SCHEDULE_MILESTONES,
  VaccineScheduleItem,
  addMonthsToDate,
  buildVaccineEventNote,
  extractVaccineKeyFromNote,
} from '@/lib/vaccine-schedule';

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

export default function V2BabyVaccinesPage() {
  const params = useParams();
  const babyId = typeof params?.id === 'string' ? params.id : '';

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
  const nowTimestamp = Date.now();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 md:px-8">
      {/* Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-[#475569]">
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
          <span className="font-extrabold text-[#0F172A]">Vaccine Timeline</span>
        </div>

        <Link
          href={`/v2/babies/${babyId}/events`}
          className="clay-card-soft inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#EC4899] hover:text-[#EC4899] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
        >
          <Clock className="h-3.5 w-3.5 text-[#EC4899]" />
          <span>Events Timeline</span>
        </Link>
      </div>

      {/* Page Header & Progress */}
      <div className="clay-card mb-6 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FBCFE8] bg-[#EC4899] text-white shadow-md shadow-pink-500/20">
              <Syringe className="h-7 w-7" />
            </div>
            <div>
              <h1 className="v2-display text-2xl font-bold tracking-tight text-[#0F172A]">
                {baby ? `Lịch tiêm chủng của ${baby.name}` : 'Vaccine Timeline'}
              </h1>
              <p className="mt-1 text-xs font-medium text-[#475569]">
                Gói Vacxin 0 - 24 tháng (Gói Toàn diện — Bệnh viện Hồng Ngọc)
              </p>
            </div>
          </div>

          <div className="clay-card-soft px-4 py-2.5 text-right">
            <p className="text-xs font-semibold text-[#475569]">Tiến độ hoàn thành</p>
            <p className="v2-display text-lg font-bold text-[#EC4899]">
              {completedCount}/{VACCINE_SCHEDULE_ITEMS.length} mục ({progressPercent}%)
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#FCE9F2] bg-[#FDF4F8] p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#EC4899] to-[#0284C7] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#EC4899]" />
              <span>
                Ngày sinh:{' '}
                <strong className="text-[#0F172A]">
                  {baby?.birthday && !Number.isNaN(new Date(baby.birthday).getTime())
                    ? formatDateVi(new Date(baby.birthday))
                    : 'Chưa xác định'}
                </strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
              <span>
                Thời hạn gói (30 tháng):{' '}
                <strong className="text-[#0F172A]">
                  {packageExpiryDate ? formatDateVi(packageExpiryDate) : '30 tháng kể từ ngày sinh'}
                </strong>
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-red-200 bg-red-50 p-4 text-sm font-semibold text-[#DC2626] sm:flex-row sm:items-center">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#DC2626] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="clay-card flex flex-col items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#EC4899]" />
          <p className="mt-3 text-xs font-semibold text-[#475569]">Đang tải lịch tiêm chủng...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Package Notes */}
          <section className="rounded-3xl border-2 border-amber-200 bg-amber-50/85 p-5 shadow-sm">
            <div className="mb-2.5 flex items-center gap-2 text-amber-900">
              <Info className="h-4 w-4 shrink-0" />
              <h2 className="v2-display text-sm font-bold">Lưu ý quan trọng của Gói Toàn diện</h2>
            </div>
            <ul className="list-disc space-y-1.5 pl-5 text-xs font-medium text-amber-900">
              {VACCINE_PACKAGE_NOTES.map((noteText) => (
                <li key={noteText}>{noteText}</li>
              ))}
            </ul>
          </section>

          {/* Timeline Groups */}
          <div className="relative ml-3 space-y-10 border-l-2 border-[#FBCFE8] pl-6">
            {groupedMilestones.map((group) => {
              const groupCompleted = group.items.filter((item) =>
                completedByKey.has(item.key),
              ).length;
              const isOverdueGroup = Boolean(
                group.recommendedDate && group.recommendedDate.getTime() < nowTimestamp,
              );

              return (
                <section key={group.months} className="relative">
                  <span className="absolute -left-[35px] top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#EC4899] shadow-sm" />

                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="v2-display text-lg font-bold text-[#0F172A]">{group.label}</h2>
                      {group.recommendedDate && (
                        <p className="text-xs font-semibold text-[#475569]">
                          Dự kiến từ: {formatDateVi(group.recommendedDate)}
                        </p>
                      )}
                    </div>
                    <span className="clay-pill px-3.5 py-1 text-xs font-bold text-[#0F172A]">
                      {groupCompleted}/{group.items.length} mục đã tiêm
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {group.items.map((item) => {
                      const completedEvent = completedByKey.get(item.key);
                      const isCompleted = Boolean(completedEvent);

                      return (
                        <div
                          key={item.key}
                          className={`rounded-3xl border-2 p-4 transition-all ${
                            isCompleted
                              ? 'border-emerald-200 bg-emerald-50/70 shadow-sm'
                              : 'clay-card hover:border-[#EC4899]'
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <div className="pt-0.5">
                              <input
                                id={`v2-vaccine-checkbox-${item.key}`}
                                type="checkbox"
                                checked={isCompleted}
                                disabled={isCompleted}
                                onChange={() => handleCheckboxClick(item)}
                                aria-label={`Đánh dấu đã tiêm ${item.name}`}
                                className="h-5 w-5 cursor-pointer rounded border-[#FBCFE8] text-[#059669] accent-[#059669] focus:ring-2 focus:ring-[#EC4899] disabled:cursor-not-allowed disabled:opacity-75"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <span className="mr-2 inline-block rounded-lg border border-[#FCE9F2] bg-[#FDF4F8] px-2 py-0.5 text-[11px] font-extrabold text-[#475569]">
                                    #{item.stt}
                                  </span>
                                  <label
                                    htmlFor={`v2-vaccine-checkbox-${item.key}`}
                                    className={`text-sm font-bold text-[#0F172A] ${
                                      isCompleted ? 'cursor-default' : 'cursor-pointer'
                                    }`}
                                  >
                                    {item.name}
                                  </label>
                                </div>

                                {isCompleted && completedEvent ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>
                                      Đã tiêm · {formatDateTimeVi(completedEvent.occurredAt)}
                                    </span>
                                  </span>
                                ) : isOverdueGroup ? (
                                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                                    Đến hạn / Quá hạn
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded-full border border-sky-200 bg-[#E0F2FE] px-2.5 py-0.5 text-xs font-bold text-[#0369A1]">
                                    Sắp tới
                                  </span>
                                )}
                              </div>

                              <p className="mt-1.5 text-xs font-medium text-[#475569]">
                                <span className="font-bold text-[#0F172A]">Phòng bệnh: </span>
                                {item.diseases}
                              </p>

                              <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-semibold">
                                <span className="rounded-xl border border-[#FCE9F2] bg-[#FDF4F8] px-2.5 py-1 text-[#475569]">
                                  Nước SX: <strong className="text-[#0F172A]">{item.origin}</strong>
                                </span>
                                <span className="rounded-xl border border-[#FCE9F2] bg-[#FDF4F8] px-2.5 py-1 text-[#475569]">
                                  Số liều (Gói Toàn diện):{' '}
                                  <strong className="text-[#0F172A]">{item.doses}</strong>
                                </span>
                                <span className="rounded-xl border border-[#FBCFE8] bg-[#FDF2F8] px-2.5 py-1 text-[#BE185D]">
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

      <V2VaccineConfirmModal
        item={selectedItem}
        isOpen={isModalOpen}
        submitting={submitting}
        error={modalError}
        onClose={handleCloseModal}
        onConfirm={handleConfirmVaccination}
      />
    </main>
  );
}
