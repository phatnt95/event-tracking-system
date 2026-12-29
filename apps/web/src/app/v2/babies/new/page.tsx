'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Baby, Loader2 } from 'lucide-react';
import { Gender } from '@baby-tracker/shared-types';
import { apiFetch, getErrorMessage } from '@/lib/api';

interface CreateBabyPayload {
  name: string;
  gender: Gender;
  birthday: string;
  nickname?: string;
  birthWeight?: number;
  birthHeight?: number;
  note?: string;
}

export default function V2CreateBabyPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [gender, setGender] = useState<Gender>(Gender.MALE);
  const [birthday, setBirthday] = useState('');
  const [birthWeight, setBirthWeight] = useState('');
  const [birthHeight, setBirthHeight] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!name.trim()) {
      setError('Baby name is required');
      setLoading(false);
      return;
    }
    if (!birthday) {
      setError('Birthday is required');
      setLoading(false);
      return;
    }

    try {
      const payload: CreateBabyPayload = {
        name: name.trim(),
        gender,
        birthday: new Date(birthday).toISOString(),
      };
      if (nickname.trim()) payload.nickname = nickname.trim();
      if (birthWeight) payload.birthWeight = parseFloat(birthWeight);
      if (birthHeight) payload.birthHeight = parseFloat(birthHeight);
      if (note.trim()) payload.note = note.trim();

      await apiFetch('/babies', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      router.push('/v2/babies');
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to register baby profile'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-xl px-4 py-8 md:py-10">
      <Link
        href="/v2/babies"
        className="mb-6 inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-bold text-[#475569] transition-colors hover:text-[#0F172A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Babies List</span>
      </Link>

      <div className="clay-card p-6 md:p-8">
        <div className="mb-6 flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#FBCFE8] bg-[#FDF2F8] text-[#EC4899]">
            <Baby className="h-6 w-6" />
          </div>
          <div>
            <h1 className="v2-display text-2xl font-bold tracking-tight text-[#0F172A]">
              New Baby Profile
            </h1>
            <p className="text-xs font-medium text-[#475569]">
              Register a new baby to track their daily activities and growth.
            </p>
          </div>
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

          <div>
            <label htmlFor="v2-baby-name" className="block text-sm font-bold text-[#0F172A]">
              Baby Name <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="v2-baby-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Liam, Sophia"
              className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="v2-baby-nickname" className="block text-sm font-bold text-[#0F172A]">
              Nickname
            </label>
            <input
              id="v2-baby-nickname"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="e.g. Lily, Sophy"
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
            <label htmlFor="v2-baby-birthday" className="block text-sm font-bold text-[#0F172A]">
              Birthday <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="v2-baby-birthday"
              type="date"
              required
              value={birthday}
              onChange={(e) => setBirthday(e.target.value)}
              className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="v2-baby-weight" className="block text-sm font-bold text-[#0F172A]">
                Birth Weight (kg)
              </label>
              <input
                id="v2-baby-weight"
                type="number"
                step="0.01"
                min="0"
                value={birthWeight}
                onChange={(e) => setBirthWeight(e.target.value)}
                placeholder="e.g. 3.45"
                className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="v2-baby-height" className="block text-sm font-bold text-[#0F172A]">
                Birth Height (cm)
              </label>
              <input
                id="v2-baby-height"
                type="number"
                step="0.1"
                min="0"
                value={birthHeight}
                onChange={(e) => setBirthHeight(e.target.value)}
                placeholder="e.g. 50.5"
                className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="v2-baby-note" className="block text-sm font-bold text-[#0F172A]">
              Notes
            </label>
            <textarea
              id="v2-baby-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Describe birth details, pediatrician remarks, or allergies..."
              rows={3}
              className="clay-input mt-1.5 block w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="clay-button flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-bold disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <span>Register Baby Profile</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
