import Link from 'next/link';
import { ArrowRight, Box, MessageSquare, Stethoscope } from 'lucide-react';
import { AppFooter, AppHeader } from '@/components/shared/AppShell';
import { ANATOMY_CASES, CASE_LIST } from '@/lib/cases-data';

export default function DashboardPage() {
  const brain = ANATOMY_CASES.brain;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AppHeader showSearch />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-8 flex flex-col gap-10">
        {/* Greeting Header */}
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-mono-sm text-primary uppercase tracking-wider">
              Clinical Anatomy Rotation
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface">Good morning, Alex.</h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Resume your neuroanatomy MRI correlation or start a new surgical module.
            </p>
          </div>
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 shrink-0"
          >
            <Box className="w-[18px] h-[18px]" />
            <span>Open 3D Workspace</span>
          </Link>
        </section>

        {/* Continue Learning */}
        <section
          aria-labelledby="continue-heading"
          className="bg-surface-card border border-outline rounded-md p-6 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-center"
        >
          <div className="bg-surface-container-low rounded overflow-hidden border border-outline aspect-[4/3]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={brain.cardImage}
              alt="Brain glioblastoma 3D anatomical preview"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                  Continue Learning
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pathology-container text-on-pathology-container font-label text-label-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-pathology" aria-hidden="true" />
                  <span>Glioblastoma</span>
                </span>
              </div>
              <span className="font-mono text-mono-sm text-on-surface-variant">Last accessed 2h ago</span>
            </div>

            <div className="flex flex-col gap-1">
              <h2 id="continue-heading" className="font-headline text-headline-md text-on-surface">
                Brain — Frontal Lobe &amp; Glioblastoma Resection
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-prose">
                You completed 5 of 7 anatomical structures and synchronized axial T1-weighted MRI slices 14–18. Next up: Corpus callosum margin review.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <div className="flex-1 max-w-md flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm text-on-surface-variant">Module Progress</span>
                  <span className="font-mono text-mono-sm text-primary tabular-nums">{brain.progressPct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${brain.progressPct}%` }} />
                </div>
              </div>

              <Link
                href="/workspace?case=brain"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 shrink-0"
              >
                <span>Continue Learning</span>
                <ArrowRight className="w-[18px] h-[18px]" />
              </Link>
            </div>
          </div>
        </section>

        {/* Explore Anatomy: 3 Case Cards */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-md text-on-surface">Explore Anatomy</h2>
            <Link href="/cases" className="font-label text-label-lg text-primary hover:underline">
              View all cases
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {CASE_LIST.map((c) => (
              <article
                key={c.slug}
                className="bg-surface-card border border-outline rounded-md overflow-hidden flex flex-col justify-between h-full"
              >
                <div>
                  <div className="aspect-[4/3] bg-surface-container-low border-b border-outline overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.cardImage} alt={c.shortTitle} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-5 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-headline text-title-md text-on-surface capitalize">
                        {c.slug}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pathology-container text-on-pathology-container font-label text-label-sm">
                        <span className="w-1.5 h-1.5 rounded-full bg-pathology" aria-hidden="true" />
                        <span>{c.diseaseBadge}</span>
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
                      {c.diseaseSummary}
                    </p>
                  </div>
                </div>
                <footer className="px-5 py-3.5 border-t border-outline flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    {c.estimatedMinutes} min &bull; {c.parts.length} structures
                  </span>
                  <Link
                    href={`/workspace?case=${c.slug}`}
                    className="inline-flex items-center gap-1 font-label text-label-lg text-primary hover:underline"
                  >
                    <span>Explore Case</span>
                    <ArrowRight className="w-[18px] h-[18px]" />
                  </Link>
                </footer>
              </article>
            ))}
          </div>
        </section>

        {/* Quick Modules */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/procedures"
            className="p-6 rounded-md bg-surface-card border border-outline hover:border-primary transition-colors flex items-start justify-between gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <span className="w-9 h-9 rounded bg-primary-container text-primary flex items-center justify-center mb-1">
                <Stethoscope className="w-5 h-5" />
              </span>
              <h3 className="font-headline text-title-md text-on-surface">Surgical Procedures</h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Step through Craniotomy, Angioplasty &amp; Stenting, and Arthroscopic ACL Reconstruction in 3D.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-primary shrink-0 mt-1" />
          </Link>

          <Link
            href="/tutor"
            className="p-6 rounded-md bg-surface-card border border-outline hover:border-primary transition-colors flex items-start justify-between gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <span className="w-9 h-9 rounded bg-primary-container text-primary flex items-center justify-center mb-1">
                <MessageSquare className="w-5 h-5" />
              </span>
              <h3 className="font-headline text-title-md text-on-surface">AI Anatomy Tutor</h3>
              <p className="font-body text-body-sm text-on-surface-variant">
                Ask clinical questions and watch the tutor highlight 3D structures and jump MRI/CT slices live.
              </p>
            </div>
            <ArrowRight className="w-5 h-5 text-primary shrink-0 mt-1" />
          </Link>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
