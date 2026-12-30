'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandMark } from './BrandMark';
import { Bell, Menu, Search, X } from 'lucide-react';
import { useState } from 'react';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/cases', label: 'Case Library' },
  { href: '/workspace', label: '3D Workspace' },
  { href: '/procedures', label: 'Procedures' },
  { href: '/tutor', label: 'AI Tutor' },
  { href: '/progress', label: 'Progress' },
];

export function AppHeader({ showSearch = false }: { showSearch?: boolean }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="bg-surface-card border-b border-outline sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 lg:gap-8">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <BrandMark />
            <span className="font-headline text-title-md text-on-surface">Anatome</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={
                    active
                      ? 'px-3 py-2 rounded bg-primary-container text-on-primary-container font-label text-label-md lg:text-label-lg whitespace-nowrap'
                      : 'px-3 py-2 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low font-label text-label-md lg:text-label-lg whitespace-nowrap transition-colors duration-state-change'
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {showSearch && (
            <label className="hidden xl:flex relative items-center w-60">
              <Search className="w-4 h-4 text-slate-grey absolute left-3 pointer-events-none" />
              <input
                type="search"
                placeholder="Search cases or structures..."
                className="w-full pl-9 pr-3 py-1.5 rounded bg-surface text-on-surface border border-outline font-body text-body-sm placeholder:text-slate-grey focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
          )}

          <button
            type="button"
            aria-label="Notifications"
            className="hidden sm:inline-flex relative items-center justify-center w-9 h-9 rounded bg-surface border border-outline text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <Bell className="w-[18px] h-[18px]" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2.5 sm:pl-2 sm:border-l sm:border-outline">
            <div
              className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-label-md shrink-0"
              aria-hidden="true"
            >
              AM
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="font-label text-label-md text-on-surface leading-tight">Alex Mercer</span>
              <span className="font-mono text-mono-sm text-on-surface-variant leading-tight">MS3 &bull; Year 3</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-outline bg-surface text-on-surface"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="md:hidden border-t border-outline bg-surface-card px-4 py-3 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={
                  active
                    ? 'px-3 py-2 rounded bg-primary-container text-on-primary-container font-label text-label-md'
                    : 'px-3 py-2 rounded text-on-surface-variant hover:bg-surface-container-low font-label text-label-md'
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}

export function AppFooter({ subtitle = 'Anatome Academic Atlas • Interactive Medical Education' }: { subtitle?: string }) {
  return (
    <footer className="bg-surface-card border-t border-outline mt-auto">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
        <span className="font-body text-body-sm text-on-surface-variant">{subtitle}</span>
        <span className="font-body text-body-sm text-on-surface-variant text-center sm:text-right">
          Educational and prototyping purposes only. Not intended for clinical diagnosis, treatment planning or patient care.
        </span>
      </div>
    </footer>
  );
}
