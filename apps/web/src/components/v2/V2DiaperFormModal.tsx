'use client';

import React, { useState } from 'react';
import {
  DiaperResponse,
  DiaperStatus,
  PoopAmount,
  PoopColor,
  PoopConsistency,
} from '@baby-tracker/shared-types';
import { Activity, Loader2, Save, X } from 'lucide-react';
import { apiFetch, getErrorMessage } from '@/lib/api';

interface V2DiaperFormModalProps {
  babyId: string;
  initialDiaper?: DiaperResponse | null;
  onClose: () => void;
  onSuccess: () => void;
}

function getDefaultOccurredAt(initialOccurredAt?: string): string {
  const date = initialOccurredAt ? new Date(initialOccurredAt) : new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function V2DiaperFormModal({
  babyId,
  initialDiaper,
  onClose,
  onSuccess,
}: V2DiaperFormModalProps) {
  const [status, setStatus] = useState<DiaperStatus>(initialDiaper?.status || DiaperStatus.PEE);
  const [occurredAt, setOccurredAt] = useState<string>(() =>
    getDefaultOccurredAt(initialDiaper?.occurredAt),
  );
  const [note, setNote] = useState(initialDiaper?.note || '');
  const [poopColor, setPoopColor] = useState<PoopColor | ''>(initialDiaper?.poopColor || '');
  const [poopConsistency, setPoopConsistency] = useState<PoopConsistency | ''>(
    initialDiaper?.poopConsistency || '',
  );
  const [poopAmount, setPoopAmount] = useState<PoopAmount | ''>(initialDiaper?.poopAmount || '');
  const [hasBlood, setHasBlood] = useState(initialDiaper?.hasBlood || false);
  const [hasMucus, setHasMucus] = useState(initialDiaper?.hasMucus || false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload: Record<string, unknown> = {
        status,
        occurredAt: new Date(occurredAt).toISOString(),
        note: note.trim() ? note : undefined,
      };

      if (status === DiaperStatus.POOP || status === DiaperStatus.BOTH) {
        if (poopColor) payload.poopColor = poopColor;
        if (poopConsistency) payload.poopConsistency = poopConsistency;
        if (poopAmount) payload.poopAmount = poopAmount;
        payload.hasBlood = hasBlood;
        payload.hasMucus = hasMucus;
      }

      if (initialDiaper) {
        await apiFetch(`/babies/${babyId}/diapers/${initialDiaper.eventId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/babies/${babyId}/diapers`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to save diaper log'));
    } finally {
      setLoading(false);
    }
  };

  const showPoopOptions = status === DiaperStatus.POOP || status === DiaperStatus.BOTH;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="v2-diaper-modal-title"
    >
      <div className="clay-card max-h-[90vh] w-full max-w-lg space-y-6 overflow-y-auto p-6 md:p-8">
        <div className="flex items-center justify-between border-b-2 border-[#FCE9F2] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h3
                id="v2-diaper-modal-title"
                className="v2-display text-xl font-bold text-[#0F172A]"
              >
                {initialDiaper ? 'Edit Diaper Log' : 'Log Diaper Change'}
              </h3>
              <p className="text-xs font-medium text-[#475569]">
                Track pee, poop, and related details.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close diaper modal"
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
              Status
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { type: DiaperStatus.PEE, label: 'Pee Only' },
                { type: DiaperStatus.POOP, label: 'Poop Only' },
                { type: DiaperStatus.BOTH, label: 'Both' },
              ].map((item) => {
                const isSelected = status === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setStatus(item.type)}
                    className={`cursor-pointer rounded-2xl border-2 px-3 py-2.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] ${
                      isSelected
                        ? 'border-[#0284C7] bg-[#E0F2FE] text-[#0369A1] shadow-sm'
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
              htmlFor="v2-diaper-occurred-at"
              className="mb-1.5 block text-sm font-bold text-[#0F172A]"
            >
              Time Occurred
            </label>
            <input
              id="v2-diaper-occurred-at"
              type="datetime-local"
              required
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="clay-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {showPoopOptions && (
            <div className="clay-card-soft space-y-4 p-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="v2-diaper-poop-color"
                    className="mb-1 block text-xs font-bold text-[#475569]"
                  >
                    Poop Color
                  </label>
                  <select
                    id="v2-diaper-poop-color"
                    value={poopColor}
                    onChange={(e) => setPoopColor(e.target.value as PoopColor)}
                    className="clay-input w-full px-3 py-2 text-sm"
                  >
                    <option value="">Select color...</option>
                    {Object.values(PoopColor).map((c) => (
                      <option key={c} value={c}>
                        {c.charAt(0) + c.slice(1).toLowerCase().replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="v2-diaper-poop-consistency"
                    className="mb-1 block text-xs font-bold text-[#475569]"
                  >
                    Poop Consistency
                  </label>
                  <select
                    id="v2-diaper-poop-consistency"
                    value={poopConsistency}
                    onChange={(e) => setPoopConsistency(e.target.value as PoopConsistency)}
                    className="clay-input w-full px-3 py-2 text-sm"
                  >
                    <option value="">Select consistency...</option>
                    {Object.values(PoopConsistency).map((c) => (
                      <option key={c} value={c}>
                        {c.charAt(0) + c.slice(1).toLowerCase().replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#475569]">Amount</label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.values(PoopAmount).map((amount) => {
                    const isSelected = poopAmount === amount;
                    return (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setPoopAmount(amount)}
                        className={`cursor-pointer rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] ${
                          isSelected
                            ? 'border-[#EC4899] bg-[#FDF2F8] text-[#DB2777]'
                            : 'border-[#FCE9F2] bg-white text-[#475569] hover:border-[#FBCFE8]'
                        }`}
                      >
                        {amount.charAt(0) + amount.slice(1).toLowerCase()}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-5 border-t-2 border-[#FCE9F2] pt-3">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={hasBlood}
                    onChange={(e) => setHasBlood(e.target.checked)}
                    className="h-4 w-4 rounded border-[#FBCFE8] text-[#DC2626] accent-[#DC2626] focus:ring-[#EC4899]"
                  />
                  <span className="text-sm font-bold text-[#DC2626]">Blood</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={hasMucus}
                    onChange={(e) => setHasMucus(e.target.checked)}
                    className="h-4 w-4 rounded border-[#FBCFE8] text-amber-600 accent-amber-600 focus:ring-[#EC4899]"
                  />
                  <span className="text-sm font-bold text-amber-700">Mucus</span>
                </label>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="v2-diaper-note"
              className="mb-1.5 block text-sm font-bold text-[#0F172A]"
            >
              Notes
            </label>
            <textarea
              id="v2-diaper-note"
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
                  <span>Save Diaper Log</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
