'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { Baby, Clock, Home, Plus, Syringe, X } from 'lucide-react';
import { BabyResponse } from '@baby-tracker/shared-types';
import { ApiError, apiFetch, clearAuthAndRedirect } from '@/lib/api';
import QuickLogActions from './QuickLogActions';

const ACTIVE_BABY_STORAGE_KEY = 'activeBabyId';
export const ACTIVE_BABY_CHANGED_EVENT = 'baby-tracker:active-baby-changed';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();

  const [babies, setBabies] = useState<BabyResponse[]>([]);
  const [storedBabyId, setStoredBabyId] = useState<string | null>(null);
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);

  const isAuthPage = pathname === '/login' || pathname === '/register';
  const isV2Route = pathname?.startsWith('/v2') ?? false;

  const routeBabyId = useMemo(() => {
    if (!pathname?.startsWith('/babies/') || pathname === '/babies/new') {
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
      console.error('Failed to load babies for mobile navigation', err);
    }
  }, []);

  useEffect(() => {
    if (isAuthPage || isV2Route) {
      return;
    }
    setStoredBabyId(localStorage.getItem(ACTIVE_BABY_STORAGE_KEY));
    void loadBabies();
  }, [isAuthPage, isV2Route, loadBabies]);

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

  if (isAuthPage || isV2Route) {
    return null;
  }

  const isHomeActive = pathname === '/';
  const isTimelineActive = /^\/babies\/[^/]+\/events(\/|$)/.test(pathname ?? '');
  const isVaccinesActive = /^\/babies\/[^/]+\/vaccines(\/|$)/.test(pathname ?? '');
  const isBabiesActive =
    pathname === '/babies' ||
    pathname === '/babies/new' ||
    (/^\/babies\/[^/]+$/.test(pathname ?? '') && !isTimelineActive && !isVaccinesActive);

  const timelineHref = activeBabyId ? `/babies/${activeBabyId}/events` : '/babies';
  const vaccinesHref = activeBabyId ? `/babies/${activeBabyId}/vaccines` : '/babies';

  const handleQuickLogClick = () => {
    if (!activeBabyId) {
      router.push('/babies/new');
      return;
    }
    setIsQuickLogOpen((prev) => !prev);
  };

  const tabClass = (active: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 rounded-2xl px-3 py-1.5 text-[10px] leading-tight transition-colors ${
      active
        ? 'bg-orange-50/80 text-[var(--primary)] font-semibold dark:bg-orange-950/30'
        : 'text-neutral-500 font-medium hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
    }`;

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md"
      >
        <div className="flex items-center justify-around rounded-3xl border border-[var(--border)] bg-[var(--card-bg)]/85 px-2 py-1.5 shadow-xl shadow-black/10 backdrop-blur-md dark:shadow-black/40">
          <Link
            href="/"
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
            className="relative -mt-5 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-lg shadow-orange-500/30 ring-4 ring-[var(--background)] transition-all hover:bg-[var(--primary-hover)] active:scale-95"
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
            href="/babies"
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm md:hidden"
          onClick={() => setIsQuickLogOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick Log"
        >
          <div
            className="w-full max-w-md rounded-t-3xl border-x border-t border-[var(--border)] bg-[var(--card-bg)] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-neutral-800 dark:text-white">Quick Log</h2>
                {activeBaby && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Logging for {activeBaby.name}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsQuickLogOpen(false)}
                aria-label="Close quick log"
                className="rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div onClick={() => setIsQuickLogOpen(false)}>
              <QuickLogActions
                hrefForType={(type) => `/babies/${activeBabyId}/events?type=${type}`}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
