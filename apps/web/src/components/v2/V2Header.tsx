'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Baby, Home as HomeIcon, LayoutGrid, LogOut, Plus, Sparkles, User } from 'lucide-react';
import { ApiError, apiFetch, clearAuthAndRedirect } from '@/lib/api';
import UiVersionSwitcher from '@/components/UiVersionSwitcher';

export default function V2Header() {
  const pathname = usePathname();
  const [profile, setProfile] = useState<{ displayName: string; email: string } | null>(null);

  useEffect(() => {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    if (!accessToken && !refreshToken) {
      clearAuthAndRedirect();
      return;
    }

    const fetchProfile = async () => {
      try {
        const user = await apiFetch<{ displayName: string; email: string }>('/auth/me');
        setProfile(user);
      } catch (err) {
        if (err instanceof ApiError && (err.statusCode === 401 || err.statusCode === 403)) {
          clearAuthAndRedirect();
          return;
        }
        console.error('Failed to load profile', err);
      }
    };

    void fetchProfile();
  }, []);

  const handleLogout = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await apiFetch('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch (err) {
      console.error('Error logging out', err);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    }
  };

  const isDashboardActive = pathname === '/v2';
  const isBabiesActive = pathname?.startsWith('/v2/babies') && pathname !== '/v2/babies/new';

  const navLinkClass = (active: boolean) =>
    `hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-sm font-semibold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] focus-visible:ring-offset-2 ${
      active
        ? 'bg-[#EC4899]/12 text-[#DB2777] border-2 border-[#FBCFE8] shadow-sm'
        : 'text-[#475569] border-2 border-transparent hover:text-[#0F172A] hover:bg-white/80'
    }`;

  return (
    <header className="sticky top-0 z-20 border-b-2 border-[#FCE9F2] bg-[#FDF2F8]/90 backdrop-blur-md px-4 py-3.5 md:px-8">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <Link
          href="/v2"
          className="flex items-center gap-3 rounded-2xl cursor-pointer transition-transform duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] focus-visible:ring-offset-2"
        >
          <span className="clay-button flex h-10 w-10 items-center justify-center rounded-2xl p-2">
            <Baby className="h-5 w-5" />
          </span>
          <div>
            <span className="v2-display flex items-center gap-1.5 text-lg font-bold tracking-tight text-[#0F172A] md:text-xl">
              <span>Baby Tracker</span>
              <span className="inline-flex items-center gap-0.5 rounded-full border border-[#FBCFE8] bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#DB2777]">
                <Sparkles className="h-2.5 w-2.5" />
                v2
              </span>
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-2 md:gap-3">
          <Link href="/v2" className={navLinkClass(isDashboardActive)}>
            <HomeIcon className="h-4 w-4" />
            <span>Dashboard</span>
          </Link>

          <Link href="/v2/babies" className={navLinkClass(isBabiesActive)}>
            <LayoutGrid className="h-4 w-4" />
            <span>Babies</span>
          </Link>

          <Link
            href="/v2/babies/new"
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold clay-button cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899] focus-visible:ring-offset-2"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Baby</span>
          </Link>

          <UiVersionSwitcher variant="v2" />

          {profile ? (
            <div className="flex items-center gap-2.5 pl-2.5 border-l-2 border-[#FCE9F2]">
              <div className="hidden md:block text-right">
                <p className="text-xs font-bold text-[#0F172A]">{profile.displayName}</p>
                <p className="text-[11px] text-[#475569]">{profile.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log Out"
                title="Log Out"
                className="flex h-9 w-9 items-center justify-center rounded-2xl border-2 border-[#FCE9F2] bg-white text-[#475569] transition-all duration-200 hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="clay-button inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EC4899]"
            >
              <User className="h-3.5 w-3.5" />
              <span>Log In</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
