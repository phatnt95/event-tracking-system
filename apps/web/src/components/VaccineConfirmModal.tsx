'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Syringe, X } from 'lucide-react';
import { VaccineScheduleItem } from '../lib/vaccine-schedule';

interface VaccineConfirmModalProps {
  item: VaccineScheduleItem | null;
  isOpen: boolean;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (occurredAtIso: string, extraNote: string) => void;
}

function getCurrentLocalDateTimeInput(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

export default function VaccineConfirmModal({
  item,
  isOpen,
  submitting,
  error,
  onClose,
  onConfirm,
}: VaccineConfirmModalProps) {
  const [occurredAt, setOccurredAt] = useState<string>(() => getCurrentLocalDateTimeInput());
  const [extraNote, setExtraNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && item) {
      setOccurredAt(getCurrentLocalDateTimeInput());
      setExtraNote('');
      setValidationError(null);
    }
  }, [isOpen, item]);

  if (!isOpen || !item) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!occurredAt.trim()) {
      setValidationError('Vui lòng chọn ngày giờ tiêm.');
      return;
    }

    const parsedDate = new Date(occurredAt);
    if (Number.isNaN(parsedDate.getTime())) {
      setValidationError('Ngày giờ tiêm không hợp lệ.');
      return;
    }

    onConfirm(parsedDate.toISOString(), extraNote);
  };

  const displayError = validationError || error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vaccine-confirm-title"
    >
      <div className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--card-bg)] p-6 shadow-xl">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="rounded-2xl bg-pink-50 p-2.5 text-pink-600 dark:bg-pink-950/30 dark:text-pink-400">
              <Syringe className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="vaccine-confirm-title"
                className="text-lg font-bold text-neutral-800 dark:text-white"
              >
                Xác nhận đã tiêm vắc xin
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Mục #{item.stt} · {item.recommendedAgeText}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
            aria-label="Đóng hộp thoại"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-5 rounded-2xl border border-[var(--border)] bg-neutral-50/70 p-4 text-sm dark:bg-neutral-900/40">
          <p className="font-semibold text-neutral-800 dark:text-white">{item.name}</p>
          <dl className="mt-2 space-y-1 text-xs text-neutral-600 dark:text-neutral-300">
            <div>
              <dt className="inline font-medium text-neutral-500">Phòng bệnh: </dt>
              <dd className="inline">{item.diseases}</dd>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5">
              <span>
                <span className="font-medium text-neutral-500">Nước SX: </span>
                {item.origin}
              </span>
              <span>
                <span className="font-medium text-neutral-500">Số liều (Gói Toàn diện): </span>
                {item.doses}
              </span>
            </div>
          </dl>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {displayError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
              {displayError}
            </div>
          )}

          <div>
            <label
              htmlFor="vaccine-occurred-at"
              className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
            >
              Ngày giờ tiêm <span className="text-red-500">*</span>
            </label>
            <input
              id="vaccine-occurred-at"
              type="datetime-local"
              required
              value={occurredAt}
              onChange={(e) => {
                setOccurredAt(e.target.value);
                if (validationError) setValidationError(null);
              }}
              disabled={submitting}
              className="block w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] disabled:opacity-60 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="vaccine-extra-note"
              className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
            >
              Ghi chú thêm (tùy chọn)
            </label>
            <textarea
              id="vaccine-extra-note"
              rows={3}
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              disabled={submitting}
              placeholder="Ví dụ: Mũi 1 tại Hồng Ngọc, bé không sốt sau tiêm..."
              className="block w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] disabled:opacity-60 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 disabled:opacity-50 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center space-x-2 rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Đang lưu...' : 'Xác nhận'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
