'use client';

import React, { useId } from 'react';
import { usePathname, useRouter } from 'next/navigation';

type UiVersion = 'v1' | 'v2';

interface UiVersionSwitcherProps {
  variant?: UiVersion;
}

function getTargetRoute(pathname: string | null, target: UiVersion): string {
  if (target === 'v1') {
    if (!pathname || pathname === '/v2') return '/';
    if (pathname.startsWith('/v2/')) return pathname.slice(3);
    return '/';
  }

  if (!pathname || pathname === '/') return '/v2';
  if (pathname.startsWith('/babies')) return `/v2${pathname}`;
  if (pathname.startsWith('/v2')) return pathname;
  return '/v2';
}

export default function UiVersionSwitcher({ variant }: UiVersionSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();
  const groupId = useId();

  const currentVersion: UiVersion = pathname?.startsWith('/v2') ? 'v2' : 'v1';
  const activeVariant: UiVersion = variant ?? currentVersion;

  const handleSelect = (target: UiVersion) => {
    if (target === currentVersion) return;
    localStorage.setItem('uiVersion', target);
    router.push(getTargetRoute(pathname, target));
  };

  const containerClass =
    activeVariant === 'v2'
      ? 'inline-flex items-center rounded-2xl border-2 border-[#FCE9F2] bg-white/80 p-0.5'
      : 'inline-flex items-center rounded-xl border border-[var(--border)] bg-neutral-100/80 p-0.5 dark:bg-neutral-800/80';

  const getOptionClass = (isSelected: boolean) => {
    if (activeVariant === 'v2') {
      return `inline-flex items-center justify-center rounded-xl px-2.5 py-1 text-xs font-bold transition-all duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-[#EC4899] peer-focus-visible:ring-offset-1 ${
        isSelected ? 'bg-[#EC4899] text-white shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
      }`;
    }

    return `inline-flex items-center justify-center rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--primary)] peer-focus-visible:ring-offset-1 ${
      isSelected
        ? 'bg-white text-[var(--primary)] shadow-sm dark:bg-neutral-900'
        : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white'
    }`;
  };

  return (
    <div role="radiogroup" aria-label="UI version" className={containerClass}>
      {(['v1', 'v2'] as const).map((version) => {
        const isSelected = currentVersion === version;
        return (
          <label key={version} className="cursor-pointer select-none">
            <input
              type="radio"
              name={`ui-version-${groupId}`}
              value={version}
              checked={isSelected}
              onChange={() => handleSelect(version)}
              className="peer sr-only"
            />
            <span className={getOptionClass(isSelected)}>{version}</span>
          </label>
        );
      })}
    </div>
  );
}
