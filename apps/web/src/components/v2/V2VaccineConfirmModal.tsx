'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Syringe, X } from 'lucide-react';
import { VaccineScheduleItem } from '@/lib/vaccine-schedule';

interface V2VaccineConfirmModalProps {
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

export default function V2VaccineConfirmModal({
  item,
  isOpen,
  submitting,
  error,
  onClose,
  onConfirm,
}: V2VaccineConfirmModalProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="v2-vaccine-confirm-title"
    >
      <div className="clay-card max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 md:p-8">
        <div className="mb-5 flex items-start justify-between gap-3 border-b-2 border-[#FCE9F2] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FBCFE8] bg-[#FDF2F8] text-[#EC4899]">
              <Syringe className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="v2-vaccine-confirm-title"
                className="v2-display text-lg font-bold text-[#0F172A]"
              >
                Xác nhận đã tiêm vắc xin
              </h3>
              <p className="text-xs font-semibold text-[#475569]">
                Mục #{item.stt} · {item.recommendedAgeText}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="cursor-pointer rounded-xl p-1.5 text-[#475569] transition-colors hover:bg-[#FDF2F8] hover:text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            aria-label="Đóng hộp thoại"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="clay-card-soft mb-5 p-4 text-sm">
          <p className="font-bold text-[#0F172A]">{item.name}</p>
          <dl className="mt-2 space-y-1 text-xs text-[#475569]">
            <div>
              <dt className="inline font-bold text-[#0F172A]">Phòng bệnh: </dt>
              <dd className="inline">{item.diseases}</dd>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5">
              <span>
                <span className="font-bold text-[#0F172A]">Nước SX: </span>
                {item.origin}
              </span>
              <span>
                <span className="font-bold text-[#0F172A]">Số liều (Gói Toàn diện): </span>
                {item.doses}
              </span>
            </div>
          </dl>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {displayError && (
            <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-3 text-sm font-semibold text-[#DC2626]">
              {displayError}
            </div>
          )}

          <div>
            <label
              htmlFor="v2-vaccine-occurred-at"
              className="mb-1.5 block text-sm font-bold text-[#0F172A]"
            >
              Ngày giờ tiêm <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="v2-vaccine-occurred-at"
              type="datetime-local"
              required
              value={occurredAt}
              onChange={(e) => {
                setOccurredAt(e.target.value);
                if (validationError) setValidationError(null);
              }}
              disabled={submitting}
              className="clay-input block w-full px-3.5 py-2.5 text-sm disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="v2-vaccine-extra-note"
              className="mb-1.5 block text-sm font-bold text-[#0F172A]"
            >
              Ghi chú thêm (tùy chọn)
            </label>
            <textarea
              id="v2-vaccine-extra-note"
              rows={3}
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              disabled={submitting}
              placeholder="Ví dụ: Mũi 1 tại Hồng Ngọc, bé không sốt sau tiêm..."
              className="clay-input block w-full px-3.5 py-2.5 text-sm placeholder:text-[#94A3B8] disabled:opacity-60"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="clay-card-soft cursor-pointer px-4 py-2.5 text-sm font-bold text-[#475569] transition-colors hover:border-[#FBCFE8] hover:text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="clay-button inline-flex cursor-pointer items-center gap-2 px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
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
