'use client';

import React, { useState } from 'react';
import { FeedResponse, FeedType } from '@baby-tracker/shared-types';
import { Droplets, Loader2, Save, X } from 'lucide-react';
import { apiFetch, getErrorMessage } from '@/lib/api';

interface V2FeedFormModalProps {
  babyId: string;
  initialFeed?: FeedResponse | null;
  onClose: () => void;
  onSuccess: () => void;
}

function getDefaultOccurredAt(initialOccurredAt?: string): string {
  const date = initialOccurredAt ? new Date(initialOccurredAt) : new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function V2FeedFormModal({
  babyId,
  initialFeed,
  onClose,
  onSuccess,
}: V2FeedFormModalProps) {
  const [feedType, setFeedType] = useState<FeedType>(initialFeed?.feedType || FeedType.FORMULA);
  const [occurredAt, setOccurredAt] = useState<string>(() =>
    getDefaultOccurredAt(initialFeed?.occurredAt),
  );
  const [note, setNote] = useState(initialFeed?.note || '');
  const [leftDuration, setLeftDuration] = useState(
    initialFeed?.leftDuration ? String(initialFeed.leftDuration) : '',
  );
  const [rightDuration, setRightDuration] = useState(
    initialFeed?.rightDuration ? String(initialFeed.rightDuration) : '',
  );
  const [preparedVolume, setPreparedVolume] = useState(
    initialFeed?.preparedVolume ? String(initialFeed.preparedVolume) : '',
  );
  const [consumedVolume, setConsumedVolume] = useState(
    initialFeed?.consumedVolume ? String(initialFeed.consumedVolume) : '',
  );
  const [brand, setBrand] = useState(initialFeed?.brand || '');
  const [stage, setStage] = useState(initialFeed?.stage || '');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const prep = preparedVolume ? parseFloat(preparedVolume) : undefined;
    const cons = consumedVolume ? parseFloat(consumedVolume) : undefined;

    if (prep !== undefined && cons !== undefined && cons > prep) {
      setError('Consumed volume cannot exceed prepared volume');
      return;
    }

    setLoading(true);

    try {
      const payload: Record<string, unknown> = {
        feedType,
        occurredAt: new Date(occurredAt).toISOString(),
        note: note.trim() ? note : undefined,
      };

      if (feedType === FeedType.BREASTFEEDING) {
        if (leftDuration) payload.leftDuration = parseFloat(leftDuration);
        if (rightDuration) payload.rightDuration = parseFloat(rightDuration);
      } else if (feedType === FeedType.BREAST_MILK_BOTTLE || feedType === FeedType.FORMULA) {
        if (prep !== undefined) payload.preparedVolume = prep;
        if (cons !== undefined) payload.consumedVolume = cons;

        if (feedType === FeedType.FORMULA) {
          if (brand.trim()) payload.brand = brand.trim();
          if (stage.trim()) payload.stage = stage.trim();
        }
      }

      if (initialFeed) {
        await apiFetch(`/babies/${babyId}/feeds/${initialFeed.eventId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/babies/${babyId}/feeds`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to save feed log'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="v2-feed-modal-title"
    >
      <div className="clay-card max-h-[90vh] w-full max-w-lg space-y-6 overflow-y-auto p-6 md:p-8">
        <div className="flex items-center justify-between border-b-2 border-[#FCE9F2] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#FED7AA] bg-[#FFF7ED] text-[#EA580C]">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <h3 id="v2-feed-modal-title" className="v2-display text-xl font-bold text-[#0F172A]">
                {initialFeed ? 'Edit Feed Log' : 'Log Feed Activity'}
              </h3>
              <p className="text-xs font-medium text-[#475569]">
                Track breastfeeding, bottle milk, or formula feeding.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close feed modal"
            className="cursor-pointer rounded-xl p-1.5 text-[#475569] transition-colors hover:bg-[#FDF2F8] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-3 text-sm font-semibold text-[#DC2626]">
              {error}
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#475569]">
              Feed Category
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { type: FeedType.BREASTFEEDING, label: 'Nursing' },
                { type: FeedType.BREAST_MILK_BOTTLE, label: 'Breast Milk' },
                { type: FeedType.FORMULA, label: 'Formula' },
              ].map((item) => {
                const isSelected = feedType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setFeedType(item.type)}
                    className={`cursor-pointer rounded-2xl border-2 px-3 py-2.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] ${
                      isSelected
                        ? 'border-[#EC4899] bg-[#FDF2F8] text-[#DB2777] shadow-sm'
                        : 'border-[#FCE9F2] bg-[#FDF4F8] text-[#475569] hover:border-[#FBCFE8] hover:text-[#0F172A]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="v2-feed-occurred-at"
              className="mb-1.5 block text-sm font-bold text-[#0F172A]"
            >
              Time Occurred
            </label>
            <input
              id="v2-feed-occurred-at"
              type="datetime-local"
              required
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {feedType === FeedType.BREASTFEEDING && (
            <div className="clay-card-soft grid grid-cols-2 gap-4 p-4">
              <div>
                <label
                  htmlFor="v2-feed-left-duration"
                  className="mb-1 block text-xs font-bold text-[#475569]"
                >
                  Left Side (minutes)
                </label>
                <input
                  id="v2-feed-left-duration"
                  type="number"
                  min="0"
                  placeholder="e.g. 15"
                  value={leftDuration}
                  onChange={(e) => setLeftDuration(e.target.value)}
                  className="clay-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="v2-feed-right-duration"
                  className="mb-1 block text-xs font-bold text-[#475569]"
                >
                  Right Side (minutes)
                </label>
                <input
                  id="v2-feed-right-duration"
                  type="number"
                  min="0"
                  placeholder="e.g. 10"
                  value={rightDuration}
                  onChange={(e) => setRightDuration(e.target.value)}
                  className="clay-input w-full px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {(feedType === FeedType.BREAST_MILK_BOTTLE || feedType === FeedType.FORMULA) && (
            <div className="clay-card-soft space-y-4 p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="v2-feed-prepared"
                    className="mb-1 block text-xs font-bold text-[#475569]"
                  >
                    Prepared Volume (ml)
                  </label>
                  <input
                    id="v2-feed-prepared"
                    type="number"
                    min="0"
                    placeholder="e.g. 150"
                    value={preparedVolume}
                    onChange={(e) => setPreparedVolume(e.target.value)}
                    className="clay-input w-full px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="v2-feed-consumed"
                    className="mb-1 block text-xs font-bold text-[#475569]"
                  >
                    Consumed Volume (ml)
                  </label>
                  <input
                    id="v2-feed-consumed"
                    type="number"
                    min="0"
                    placeholder="e.g. 120"
                    value={consumedVolume}
                    onChange={(e) => setConsumedVolume(e.target.value)}
                    className="clay-input w-full px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {feedType === FeedType.FORMULA && (
                <div className="grid grid-cols-2 gap-4 border-t-2 border-[#FCE9F2] pt-3">
                  <div>
                    <label
                      htmlFor="v2-feed-brand"
                      className="mb-1 block text-xs font-bold text-[#475569]"
                    >
                      Formula Brand
                    </label>
                    <input
                      id="v2-feed-brand"
                      type="text"
                      placeholder="e.g. Similac / Enfamil"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      className="clay-input w-full px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="v2-feed-stage"
                      className="mb-1 block text-xs font-bold text-[#475569]"
                    >
                      Stage
                    </label>
                    <input
                      id="v2-feed-stage"
                      type="text"
                      placeholder="e.g. Stage 1"
                      value={stage}
                      onChange={(e) => setStage(e.target.value)}
                      className="clay-input w-full px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label htmlFor="v2-feed-note" className="mb-1.5 block text-sm font-bold text-[#0F172A]">
              Notes
            </label>
            <textarea
              id="v2-feed-note"
              rows={2}
              placeholder="Optional notes..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="clay-card-soft flex-1 cursor-pointer px-4 py-2.5 text-sm font-bold text-[#475569] transition-colors hover:border-[#FBCFE8] hover:text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="clay-button flex flex-1 cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Feed</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
