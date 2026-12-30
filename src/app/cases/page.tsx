'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { AppFooter, AppHeader } from '@/components/shared/AppShell';
import { CASE_LIST } from '@/lib/cases-data';
import { CaseSlug } from '@/lib/types';

export default function CaseLibraryPage() {
  const [category, setCategory] = useState<'all' | CaseSlug>('all');
  const [query, setQuery] = useState('');

  const filtered = CASE_LIST.filter((c) => {
    const matchesCat = category === 'all' || c.slug === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.diseaseName.toLowerCase().includes(q) ||
      c.systemLabel.toLowerCase().includes(q) ||
      c.parts.some((p) => p.displayName.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  const filters: { id: 'all' | CaseSlug; label: string }[] = [
    { id: 'all', label: 'All Organs (3)' },
    { id: 'brain', label: 'Neuroanatomy' },
    { id: 'heart', label: 'Cardiovascular' },
    { id: 'knee', label: 'Musculoskeletal' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AppHeader />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-mono-sm text-primary uppercase tracking-wider">
              Curated Clinical Cases
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface">Anatomy Case Library</h1>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose">
              Explore real 3D anatomical `.glb` models paired with synchronized MRI/CT scans, pathology markers, and guided surgical modules.
            </p>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-card border border-outline rounded-md p-4">
            <label className="relative flex items-center w-full md:w-80">
              <Search className="w-[18px] h-[18px] text-slate-grey absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cases or pathologies..."
                className="w-full pl-9 pr-3 py-2 rounded bg-surface text-on-surface border border-outline font-body text-body-md placeholder:text-slate-grey focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Organ category filters">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCategory(f.id)}
                  className={
                    category === f.id
                      ? 'px-3.5 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-md transition-colors'
                      : 'px-3.5 py-1.5 rounded-full bg-surface text-on-surface-variant border border-outline hover:border-primary font-label text-label-md transition-colors'
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {filtered.map((c) => {
            const diffCls =
              c.difficulty === 'Foundational'
                ? 'bg-success-container text-on-success-container'
                : 'bg-warning-container text-on-warning-container';

            return (
              <article
                key={c.slug}
                className="bg-surface-card border border-outline rounded-md overflow-hidden flex flex-col justify-between h-full"
              >
                <div>
                  <div className="aspect-[4/3] bg-surface-container-low border-b border-outline relative overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={c.cardImage}
                      alt={`${c.shortTitle} with ${c.diseaseName}`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-surface-card border border-outline font-mono text-mono-sm text-on-surface">
                      {c.category}
                    </span>
                  </div>

                  <div className="p-6 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-headline text-headline-sm text-on-surface capitalize">
                        {c.slug}
                      </h2>
                      <span className={`px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0 ${diffCls}`}>
                        {c.difficulty}
                      </span>
                    </div>

                    <div className="p-3 rounded bg-pathology-container flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-pathology shrink-0" aria-hidden="true" />
                      <span className="font-label text-label-md text-on-pathology-container">
                        {c.diseaseName}
                      </span>
                    </div>

                    <p className="font-body text-body-md text-on-surface-variant">
                      {c.diseaseSummary}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="px-2 py-0.5 rounded bg-surface-container-low font-mono text-mono-sm text-on-surface-variant">
                        {c.parts.length} Structures
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container-low font-mono text-mono-sm text-on-surface-variant">
                        {c.totalSlices} {c.slug === 'heart' ? 'CT' : 'MRI'} Slices
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container-low font-mono text-mono-sm text-on-surface-variant">
                        {c.variants.length} 3D Models
                      </span>
                    </div>
                  </div>
                </div>

                <footer className="px-6 py-4 border-t border-outline flex items-center justify-between bg-surface-container-low">
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    Est. {c.estimatedMinutes} min
                  </span>
                  <Link
                    href={`/workspace?case=${c.slug}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity"
                  >
                    <span>Explore Case</span>
                    <ArrowRight className="w-[18px] h-[18px]" />
                  </Link>
                </footer>
              </article>
            );
          })}
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
