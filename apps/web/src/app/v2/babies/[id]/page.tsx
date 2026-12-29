'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Baby,
  CheckCircle2,
  Clock,
  Loader2,
  Save,
  Syringe,
  Trash2,
} from 'lucide-react';
import { BabyResponse, Gender } from '@baby-tracker/shared-types';
import { apiFetch, getErrorMessage } from '@/lib/api';

interface UpdateBabyPayload {
  name: string;
  gender: Gender;
  birthday: string;
  nickname: string | null;
  birthWeight: number | null;
  birthHeight: number | null;
  note: string | null;
}

export default function V2EditBabyPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params?.id === 'string' ? params.id : '';

  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [gender, setGender] = useState<Gender>(Gender.MALE);
  const [birthday, setBirthday] = useState('');
  const [birthWeight, setBirthWeight] = useState('');
  const [birthHeight, setBirthHeight] = useState('');
  const [note, setNote] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetchBaby = async () => {
      setLoading(true);
      setError('');
      try {
        const baby = await apiFetch<BabyResponse>(`/babies/${id}`);
        setName(baby.name);
        setNickname(baby.nickname || '');
        setGender(baby.gender);
        if (baby.birthday) {
          const date = new Date(baby.birthday);
          const yyyy = date.getFullYear();
          const mm = String(date.getMonth() + 1).padStart(2, '0');
          const dd = String(date.getDate()).padStart(2, '0');
          setBirthday(`${yyyy}-${mm}-${dd}`);
        }
        setBirthWeight(typeof baby.birthWeight === 'number' ? String(baby.birthWeight) : '');
        setBirthHeight(typeof baby.birthHeight === 'number' ? String(baby.birthHeight) : '');
        setNote(baby.note || '');
      } catch (err: unknown) {
        setError(getErrorMessage(err, 'Failed to load baby profile'));
      } finally {
        setLoading(false);
      }
    };
    void fetchBaby();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setSaving(true);

    if (!name.trim()) {
      setError('Baby name is required');
      setSaving(false);
      return;
    }
    if (!birthday) {
      setError('Birthday is required');
      setSaving(false);
      return;
    }

    try {
      const payload: UpdateBabyPayload = {
        name: name.trim(),
        gender,
        birthday: new Date(birthday).toISOString(),
        nickname: nickname.trim() ? nickname.trim() : null,
        birthWeight: birthWeight ? parseFloat(birthWeight) : null,
        birthHeight: birthHeight ? parseFloat(birthHeight) : null,
        note: note.trim() ? note.trim() : null,
      };

      await apiFetch(`/babies/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });

      setSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to update baby profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (
      !confirm(
        'Are you sure you want to archive this baby profile? This will hide it from active dashboards.',
      )
    ) {
      return;
    }

    setError('');
    setArchiving(true);
    try {
      await apiFetch(`/babies/${id}/archive`, { method: 'POST' });
      router.push('/v2/babies');
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to archive baby profile'));
      setArchiving(false);
    }
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-8 md:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/v2/babies"
          className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-bold text-[#475569] transition-colors hover:text-[#0F172A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Babies List</span>
        </Link>

        {id && (
          <div className="flex items-center gap-2">
            <Link
              href={`/v2/babies/${id}/events`}
              className="clay-card-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#EC4899] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            >
              <Clock className="h-3.5 w-3.5 text-[#EC4899]" />
              <span>Timeline</span>
            </Link>
            <Link
              href={`/v2/babies/${id}/vaccines`}
              className="clay-button-accent inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            >
              <Syringe className="h-3.5 w-3.5" />
              <span>Vaccines</span>
            </Link>
          </div>
        )}
      </div>

      {loading ? (
        <div className="clay-card flex flex-col items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#EC4899]" />
          <p className="mt-3 text-xs font-semibold text-[#475569]">
            Loading baby profile details...
          </p>
        </div>
      ) : (
        <div className="clay-card p-6 md:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#FBCFE8] bg-[#FDF2F8] text-[#EC4899]">
                <Baby className="h-6 w-6" />
              </div>
              <div>
                <h1 className="v2-display text-2xl font-bold tracking-tight text-[#0F172A]">
                  {name || 'Baby Profile'}
                </h1>
                <p className="text-xs font-medium text-[#475569]">
                  Edit or manage this baby profile.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleArchive()}
              disabled={archiving}
              className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-bold text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            >
              {archiving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>Archive</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm font-semibold text-[#DC2626]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Profile updated successfully!</span>
              </div>
            )}

            <div>
              <label htmlFor="v2-edit-name" className="block text-sm font-bold text-[#0F172A]">
                Baby Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="v2-edit-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="v2-edit-nickname" className="block text-sm font-bold text-[#0F172A]">
                Nickname
              </label>
              <input
                id="v2-edit-nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <span className="mb-2 block text-sm font-bold text-[#0F172A]">
                Gender <span className="text-[#DC2626]">*</span>
              </span>
              <div className="grid grid-cols-3 gap-3">
                {[Gender.MALE, Gender.FEMALE, Gender.OTHER].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`rounded-2xl border-2 px-4 py-2.5 text-sm font-bold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] ${
                      gender === g
                        ? 'border-[#EC4899] bg-[#FDF2F8] text-[#DB2777] shadow-sm'
                        : 'border-[#FCE9F2] bg-white text-[#475569] hover:border-[#FBCFE8] hover:text-[#0F172A]'
                    }`}
                  >
                    {g.charAt(0) + g.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="v2-edit-birthday" className="block text-sm font-bold text-[#0F172A]">
                Birthday <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="v2-edit-birthday"
                type="date"
                required
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="v2-edit-weight" className="block text-sm font-bold text-[#0F172A]">
                  Birth Weight (kg)
                </label>
                <input
                  id="v2-edit-weight"
                  type="number"
                  step="0.01"
                  min="0"
                  value={birthWeight}
                  onChange={(e) => setBirthWeight(e.target.value)}
                  className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="v2-edit-height" className="block text-sm font-bold text-[#0F172A]">
                  Birth Height (cm)
                </label>
                <input
                  id="v2-edit-height"
                  type="number"
                  step="0.1"
                  min="0"
                  value={birthHeight}
                  onChange={(e) => setBirthHeight(e.target.value)}
                  className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="v2-edit-note" className="block text-sm font-bold text-[#0F172A]">
                Notes
              </label>
              <textarea
                id="v2-edit-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="clay-button flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-bold disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2"
              >
                {saving ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Save className="h-5 w-5" />
                )}
                <span>Save Profile Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
