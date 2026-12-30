import Link from 'next/link';
import { AppFooter, AppHeader } from '@/components/shared/AppShell';
import { CASE_LIST } from '@/lib/cases-data';

const WEEKLY = [
  { day: 'Mon', hrs: '0.9h', pct: 45, hi: false },
  { day: 'Tue', hrs: '1.5h', pct: 75, hi: true },
  { day: 'Wed', hrs: '1.1h', pct: 55, hi: false },
  { day: 'Thu', hrs: '1.8h', pct: 90, hi: true },
  { day: 'Fri', hrs: '1.2h', pct: 60, hi: false },
  { day: 'Sat', hrs: '0.6h', pct: 30, hi: false },
  { day: 'Sun', hrs: '1.3h', pct: 65, hi: true },
];

export default function ProgressPage() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AppHeader />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">
        <section className="flex flex-col gap-1">
          <span className="font-mono text-mono-sm text-primary uppercase tracking-wider">
            Academic Analytics
          </span>
          <h1 className="font-headline text-headline-lg text-on-surface">Student Learning Progress</h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Curriculum mastery across 3D anatomical structures, MRI/CT slice correlation, and surgical procedure modules.
          </p>
        </section>

        {/* 5-Metric Academic Summary */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <article className="bg-surface-card border border-outline rounded-md p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Overall Progress</span>
            <span className="font-headline text-headline-lg text-primary tabular-nums">72%</span>
            <span className="font-mono text-mono-sm text-on-surface-variant">+8% this month</span>
          </article>
          <article className="bg-surface-card border border-outline rounded-md p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Cases Explored</span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">3 / 3</span>
            <span className="font-mono text-mono-sm text-on-surface-variant">Brain, Heart, Knee</span>
          </article>
          <article className="bg-surface-card border border-outline rounded-md p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Structures Studied</span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">16 / 22</span>
            <span className="font-mono text-mono-sm text-on-surface-variant">73% verified</span>
          </article>
          <article className="bg-surface-card border border-outline rounded-md p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Procedures Completed</span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">1 / 3</span>
            <span className="font-mono text-mono-sm text-on-surface-variant">Angioplasty done</span>
          </article>
          <article className="bg-surface-card border border-outline rounded-md p-5 flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface-variant">Learning Streak</span>
            <span className="font-headline text-headline-lg text-on-surface tabular-nums">11 days</span>
            <span className="font-mono text-mono-sm text-success">Consistent daily study</span>
          </article>
        </section>

        {/* Weekly Activity + Topics */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface-card border border-outline rounded-md p-6 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">Weekly Learning Activity</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Study hours logged per day (Mon–Sun)
                </p>
              </div>
              <span className="font-mono text-mono-md text-primary tabular-nums">8.4 hrs total</span>
            </div>

            <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4 border-b border-outline pb-2">
              {WEEKLY.map((d) => (
                <div key={d.day} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      d.hi ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {d.hrs}
                  </span>
                  <div
                    className={`w-full rounded-sm ${d.hi ? 'bg-primary' : 'bg-secondary-container'}`}
                    style={{ height: `${d.pct}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-3 text-center font-mono text-mono-sm text-on-surface-variant">
              {WEEKLY.map((d) => (
                <span key={d.day}>{d.day}</span>
              ))}
            </div>
          </div>

          <div className="bg-surface-card border border-outline rounded-md p-6 flex flex-col gap-5">
            <h2 className="font-headline text-headline-sm text-on-surface">Recently Accessed Topics</h2>
            <div className="divide-y divide-outline">
              {CASE_LIST.map((c) => (
                <Link
                  key={c.slug}
                  href={`/workspace?case=${c.slug}`}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-surface-container-low/60 -mx-2 px-2 rounded transition-colors"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-headline text-title-md text-on-surface truncate">
                      {c.title}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                      {c.completedStructures} of {c.parts.length} structures &bull; {c.scanModality}
                    </span>
                  </div>
                  <span className="font-mono text-mono-md text-primary tabular-nums shrink-0">
                    {c.progressPct}%
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
