'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Baby,
  Calendar,
  Clock,
  Pencil,
  Plus,
  RefreshCw,
  Ruler,
  Scale,
  Syringe,
  Trash2,
} from 'lucide-react';
import { BabyResponse, Gender } from '@baby-tracker/shared-types';
import { apiFetch, getErrorMessage } from '@/lib/api';

function calculateAge(birthdayStr: string): string {
  const birthday = new Date(birthdayStr);
  const today = new Date();
  let diffMonths =
    (today.getFullYear() - birthday.getFullYear()) * 12 + today.getMonth() - birthday.getMonth();
  if (today.getDate() < birthday.getDate()) {
    diffMonths--;
  }

  if (diffMonths < 0) return 'Just born';
  if (diffMonths === 0) {
    const diffDays = Math.max(
      0,
      Math.floor((today.getTime() - birthday.getTime()) / (1000 * 60 * 60 * 24)),
    );
    return `${diffDays} day${diffDays === 1 ? '' : 's'} old`;
  }
  if (diffMonths < 12) {
    return `${diffMonths} month${diffMonths > 1 ? 's' : ''} old`;
  }
  const years = Math.floor(diffMonths / 12);
  const months = diffMonths % 12;
  return `${years} yr${years > 1 ? 's' : ''}${months ? ` ${months} mo` : ''}`;
}

export default function V2BabiesListPage() {
  const [babies, setBabies] = useState<BabyResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);

  const fetchBabies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<BabyResponse[]>('/babies');
      setBabies(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to load baby profiles.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBabies();
  }, [fetchBabies]);

  const handleArchive = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to archive ${name}'s profile?`)) return;
    setArchivingId(id);
    setError(null);
    try {
      await apiFetch(`/babies/${id}/archive`, { method: 'POST' });
      setBabies((prev) => prev.filter((b) => b.id !== id));
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Failed to archive baby profile.'));
    } finally {
      setArchivingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 md:px-8 md:py-10">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="v2-display text-3xl font-bold tracking-tight text-[#0F172A]">My Babies</h1>
          <p className="mt-1 text-sm font-medium text-[#475569]">
            Select or manage your registered baby profiles.
          </p>
        </div>

        <Link
          href="/v2/babies/new"
          className="clay-button inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2"
        >
          <Plus className="h-5 w-5" />
          <span>Add New Baby</span>
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="clay-card mb-6 flex flex-wrap items-center justify-between gap-3 border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#DC2626]"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchBabies()}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#FECACA] bg-white px-3 py-1.5 text-xs font-bold text-[#DC2626] transition-colors hover:bg-[#FEF2F2] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="clay-card h-60 animate-pulse border-[#FCE9F2] bg-[#FDF4F8] p-6"
            />
          ))}
        </div>
      ) : babies.length === 0 ? (
        <div className="clay-card mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto mb-4 inline-flex rounded-3xl border-2 border-[#FBCFE8] bg-[#FDF2F8] p-4 text-[#EC4899]">
            <Baby className="h-10 w-10" />
          </div>
          <h2 className="v2-display text-xl font-bold text-[#0F172A]">No babies registered yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-[#475569]">
            Add your baby profile to start tracking feeding times, diaper logs, sleep, and vaccines.
          </p>
          <Link
            href="/v2/babies/new"
            className="clay-button mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
          >
            <Plus className="h-5 w-5" />
            <span>Get Started</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {babies.map((baby) => (
            <article key={baby.id} className="clay-card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 ${
                        baby.gender === Gender.MALE
                          ? 'border-sky-200 bg-sky-50 text-[#0284C7]'
                          : 'border-pink-200 bg-pink-50 text-[#EC4899]'
                      }`}
                    >
                      <Baby className="h-6 w-6" />
                    </div>
                    <div>
                      <h2 className="v2-display text-lg font-bold text-[#0F172A]">{baby.name}</h2>
                      {baby.nickname && (
                        <p className="text-xs font-medium text-[#475569]">
                          &quot;{baby.nickname}&quot;
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleArchive(baby.id, baby.name)}
                    disabled={archivingId === baby.id}
                    aria-label={`Archive ${baby.name}`}
                    title="Archive Profile"
                    className="rounded-xl border-2 border-[#FCE9F2] bg-white p-2 text-[#475569] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626] disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 space-y-2 border-t-2 border-[#FCE9F2] pt-4 text-xs font-medium text-[#475569]">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 shrink-0 text-[#EC4899]" />
                    <span>
                      {new Date(baby.birthday).toLocaleDateString()} ({calculateAge(baby.birthday)})
                    </span>
                  </div>
                  {typeof baby.birthWeight === 'number' && (
                    <div className="flex items-center gap-2">
                      <Scale className="h-4 w-4 shrink-0 text-[#0284C7]" />
                      <span>Birth Weight: {baby.birthWeight} kg</span>
                    </div>
                  )}
                  {typeof baby.birthHeight === 'number' && (
                    <div className="flex items-center gap-2">
                      <Ruler className="h-4 w-4 shrink-0 text-[#0284C7]" />
                      <span>Birth Height: {baby.birthHeight} cm</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 border-t-2 border-[#FCE9F2] pt-4">
                <Link
                  href={`/v2/babies/${baby.id}`}
                  className="clay-card-soft flex items-center justify-center gap-1 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#EC4899] hover:text-[#DB2777] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Link>
                <Link
                  href={`/v2/babies/${baby.id}/events`}
                  className="clay-card-soft flex items-center justify-center gap-1 py-2 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#EC4899] hover:text-[#DB2777] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Timeline</span>
                </Link>
                <Link
                  href={`/v2/babies/${baby.id}/vaccines`}
                  className="clay-card-soft flex items-center justify-center gap-1 py-2 text-xs font-bold text-[#0284C7] transition-colors hover:border-[#0284C7] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                >
                  <Syringe className="h-3.5 w-3.5" />
                  <span>Vaccines</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
