'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { Baby, Clock, Home, Plus, Syringe, X } from 'lucide-react';
import { BabyResponse } from '@baby-tracker/shared-types';
import { ApiError, apiFetch, clearAuthAndRedirect } from '@/lib/api';
import { ACTIVE_BABY_CHANGED_EVENT } from '@/components/MobileBottomNav';
import { QUICK_LOG_ACTIONS } from '@/components/QuickLogActions';

const ACTIVE_BABY_STORAGE_KEY = 'activeBabyId';

export default function V2MobileBottomNav() {
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();

  const [babies, setBabies] = useState<BabyResponse[]>([]);
  const [storedBabyId, setStoredBabyId] = useState<string | null>(null);
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);

  const routeBabyId = useMemo(() => {
    if (!pathname?.startsWith('/v2/babies/') || pathname === '/v2/babies/new') {
      return null;
    }
    return typeof params?.id === 'string' ? params.id : null;
  }, [params?.id, pathname]);

  const loadBabies = useCallback(async () => {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    if (!accessToken && !refreshToken) {
      return;
    }

    try {
      const result = await apiFetch<BabyResponse[]>('/babies');
      setBabies(result);
    } catch (err) {
      if (err instanceof ApiError && (err.statusCode === 401 || err.statusCode === 403)) {
        clearAuthAndRedirect();
        return;
      }
      console.error('Failed to load babies for v2 mobile navigation', err);
    }
  }, []);

  useEffect(() => {
    setStoredBabyId(localStorage.getItem(ACTIVE_BABY_STORAGE_KEY));
    void loadBabies();
  }, [loadBabies]);

  useEffect(() => {
    if (routeBabyId) {
      localStorage.setItem(ACTIVE_BABY_STORAGE_KEY, routeBabyId);
      setStoredBabyId(routeBabyId);
    }
  }, [routeBabyId]);

  useEffect(() => {
    const syncStoredBaby = () => {
      const nextId = localStorage.getItem(ACTIVE_BABY_STORAGE_KEY);
      setStoredBabyId(nextId);
      if (nextId && !babies.some((baby) => baby.id === nextId)) {
        void loadBabies();
      }
    };

    window.addEventListener(ACTIVE_BABY_CHANGED_EVENT, syncStoredBaby);
    window.addEventListener('storage', syncStoredBaby);
    return () => {
      window.removeEventListener(ACTIVE_BABY_CHANGED_EVENT, syncStoredBaby);
      window.removeEventListener('storage', syncStoredBaby);
    };
  }, [babies, loadBabies]);

  useEffect(() => {
    setIsQuickLogOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isQuickLogOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsQuickLogOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQuickLogOpen]);

  const activeBabyId = useMemo(() => {
    if (routeBabyId) {
      return routeBabyId;
    }
    if (storedBabyId && babies.some((baby) => baby.id === storedBabyId)) {
      return storedBabyId;
    }
    return babies[0]?.id ?? null;
  }, [babies, routeBabyId, storedBabyId]);

  const activeBaby = useMemo(
    () => babies.find((baby) => baby.id === activeBabyId) ?? null,
    [activeBabyId, babies],
  );

  const isHomeActive = pathname === '/v2';
  const isTimelineActive = /^\/v2\/babies\/[^/]+\/events(\/|$)/.test(pathname ?? '');
  const isVaccinesActive = /^\/v2\/babies\/[^/]+\/vaccines(\/|$)/.test(pathname ?? '');
  const isBabiesActive =
    pathname === '/v2/babies' ||
    pathname === '/v2/babies/new' ||
    (/^\/v2\/babies\/[^/]+$/.test(pathname ?? '') && !isTimelineActive && !isVaccinesActive);

  const timelineHref = activeBabyId ? `/v2/babies/${activeBabyId}/events` : '/v2/babies';
  const vaccinesHref = activeBabyId ? `/v2/babies/${activeBabyId}/vaccines` : '/v2/babies';

  const handleQuickLogClick = () => {
    if (!activeBabyId) {
      router.push('/v2/babies/new');
      return;
    }
    setIsQuickLogOpen((prev) => !prev);
  };

  const tabClass = (active: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 rounded-2xl px-3 py-1.5 text-[10px] leading-tight transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] ${
      active
        ? 'bg-[#FDF2F8] text-[#DB2777] font-bold border border-[#FBCFE8] shadow-sm'
        : 'text-[#475569] font-semibold hover:text-[#0F172A]'
    }`;

  return (
    <>
      <nav
        aria-label="Mobile v2 navigation"
        className="md:hidden fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md"
      >
        <div className="clay-pill flex items-center justify-around px-2 py-1.5 backdrop-blur-md">
          <Link
            href="/v2"
            aria-label="Home"
            aria-current={isHomeActive ? 'page' : undefined}
            className={tabClass(isHomeActive)}
          >
            <Home className="h-5 w-5" />
            <span>Home</span>
          </Link>

          <Link
            href={timelineHref}
            aria-label="Timeline"
            aria-current={isTimelineActive ? 'page' : undefined}
            className={tabClass(isTimelineActive)}
          >
            <Clock className="h-5 w-5" />
            <span>Timeline</span>
          </Link>

          <button
            type="button"
            onClick={handleQuickLogClick}
            aria-label="Quick log activity"
            aria-expanded={activeBabyId ? isQuickLogOpen : undefined}
            className="clay-button relative -mt-6 flex h-14 w-14 items-center justify-center rounded-full ring-4 ring-[#FDF2F8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7] focus-visible:ring-offset-2"
          >
            <Plus
              className={`h-6 w-6 transition-transform duration-200 ${
                isQuickLogOpen ? 'rotate-45' : ''
              }`}
            />
          </button>

          <Link
            href={vaccinesHref}
            aria-label="Vaccines"
            aria-current={isVaccinesActive ? 'page' : undefined}
            className={tabClass(isVaccinesActive)}
          >
            <Syringe className="h-5 w-5" />
            <span>Vaccines</span>
          </Link>

          <Link
            href="/v2/babies"
            aria-label="Babies"
            aria-current={isBabiesActive ? 'page' : undefined}
            className={tabClass(isBabiesActive)}
          >
            <Baby className="h-5 w-5" />
            <span>Babies</span>
          </Link>
        </div>
      </nav>

      {isQuickLogOpen && activeBabyId && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/35 backdrop-blur-sm md:hidden"
          onClick={() => setIsQuickLogOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick Log"
        >
          <div
            className="w-full max-w-md rounded-t-[28px] border-x-2 border-t-2 border-[#FBCFE8] bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="v2-display text-lg font-bold text-[#0F172A]">Quick Log</h2>
                {activeBaby && (
                  <p className="text-xs font-medium text-[#475569]">
                    Logging for {activeBaby.name}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsQuickLogOpen(false)}
                aria-label="Close quick log"
                className="rounded-2xl border-2 border-[#FCE9F2] bg-[#FDF2F8] p-2 text-[#475569] transition-colors hover:border-[#FBCFE8] hover:text-[#0F172A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {QUICK_LOG_ACTIONS.map((item) => (
                <Link
                  key={item.type}
                  href={`/v2/babies/${activeBabyId}/events?type=${item.type}`}
                  onClick={() => setIsQuickLogOpen(false)}
                  className="clay-card-soft flex flex-col items-center justify-center p-3.5 text-center transition-all duration-200 hover:border-[#EC4899] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
                >
                  <item.icon className={`mb-1.5 h-5 w-5 ${item.color}`} />
                  <span className="text-xs font-bold text-[#0F172A]">{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
