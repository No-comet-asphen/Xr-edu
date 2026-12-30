'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink } from 'lucide-react';
import { AppFooter, AppHeader } from '@/components/shared/AppShell';
import { ANATOMY_CASES } from '@/lib/cases-data';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { CaseSlug } from '@/lib/types';

const AnatomyCanvas = dynamic(
  () => import('@/components/viewer/AnatomyCanvas').then((m) => m.AnatomyCanvas),
  { ssr: false }
);

export default function ProceduresPage() {
  const activeCaseSlug = useAnatomyStore((s) => s.activeCaseSlug);
  const currentStep = useAnatomyStore((s) => s.currentStep);
  const loadCase = useAnatomyStore((s) => s.loadCase);
  const goToProcedureStep = useAnatomyStore((s) => s.goToProcedureStep);

  const activeCase = ANATOMY_CASES[activeCaseSlug];
  const step =
    activeCase.procedureSteps.find((s) => s.stepOrder === currentStep) ??
    activeCase.procedureSteps[0];
  const pct = Math.round((step.stepOrder / activeCase.procedureSteps.length) * 100);

  const switcher: { slug: CaseSlug; label: string }[] = [
    { slug: 'brain', label: 'Brain: Craniotomy' },
    { slug: 'heart', label: 'Heart: Angioplasty' },
    { slug: 'knee', label: 'Knee: ACL Graft' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AppHeader />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-mono-sm text-primary uppercase tracking-wider">
              Guided Surgical Learning
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface">
              {activeCase.procedureTitle}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Step-by-step anatomical approach, critical structures at risk, and live 3D operative visualization.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-2 p-1 rounded bg-surface-card border border-outline"
            role="group"
            aria-label="Select surgical procedure"
          >
            {switcher.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => {
                  loadCase(item.slug);
                  goToProcedureStep(1);
                }}
                className={
                  activeCaseSlug === item.slug
                    ? 'px-3.5 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md transition-colors'
                    : 'px-3.5 py-2 rounded-sm text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors'
                }
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* Horizontal Procedure Stepper */}
        <section className="bg-surface-card border border-outline rounded-md p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-mono-sm text-primary">
              STEP {step.stepOrder} OF {activeCase.procedureSteps.length}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm">
              {pct}% Procedure Complete
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeCase.procedureSteps.map((s) => {
              const active = s.stepOrder === step.stepOrder;
              const done = s.stepOrder < step.stepOrder;
              const cls = active
                ? 'border-primary bg-primary-container text-on-primary-container'
                : done
                  ? 'border-success bg-success-container text-on-success-container'
                  : 'border-outline bg-surface text-on-surface-variant hover:border-secondary';
              return (
                <button
                  key={s.stepOrder}
                  type="button"
                  onClick={() => goToProcedureStep(s.stepOrder)}
                  className={`text-left p-3.5 rounded border flex items-center justify-between gap-3 transition-colors ${cls}`}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-mono-sm">PHASE 0{s.stepOrder}</span>
                    <span className="font-headline text-title-md">{s.title}</span>
                  </div>
                  {done && <CheckCircle2 className="w-5 h-5 text-success shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Split Operative View: Live 3D + Explanation */}
        <section className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 items-start">
          <div className="bg-viewport-bg border border-outline rounded-md p-5 flex flex-col gap-4 text-on-viewport">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-mono-sm text-secondary">LIVE OPERATIVE 3D VIEW</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pathology-container text-on-pathology-container font-label text-label-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-pathology" aria-hidden="true" />
                <span>Focus: {step.focusLabel}</span>
              </span>
            </div>

            <div className="aspect-video bg-viewport-surface rounded overflow-hidden border border-slate-grey/60">
              <AnatomyCanvas compactPins />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-secondary">
              <span className="font-mono text-mono-sm">Trajectory: {step.trajectory}</span>
              <Link
                href={`/workspace?case=${activeCaseSlug}`}
                className="font-label text-label-md text-on-viewport hover:underline inline-flex items-center gap-1"
              >
                <span>Inspect in 3D Workspace</span>
                <ExternalLink className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <article className="bg-surface-card border border-outline rounded-md p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-mono-sm text-primary uppercase">
                PHASE 0{step.stepOrder}
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">{step.title}</h2>
            </div>

            <p className="font-body text-body-lg text-on-surface text-pretty">{step.summary}</p>

            <div className="p-4 rounded bg-surface-container-low border border-outline flex flex-col gap-2">
              <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                Focus Anatomical Structure
              </span>
              <span className="font-headline text-title-md text-primary">{step.focusLabel}</span>
              <p className="font-body text-body-sm text-on-surface-variant">{step.safetyNote}</p>
            </div>

            <div className="pt-4 border-t border-outline flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={step.stepOrder === 1}
                onClick={() => goToProcedureStep(step.stepOrder - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded bg-surface border border-outline text-on-surface font-label text-label-lg hover:bg-surface-container-low disabled:opacity-40"
              >
                <ArrowLeft className="w-[18px] h-[18px]" />
                <span>Previous Step</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  goToProcedureStep(
                    step.stepOrder < activeCase.procedureSteps.length ? step.stepOrder + 1 : 1
                  )
                }
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
              >
                <span>
                  {step.stepOrder === activeCase.procedureSteps.length
                    ? 'Restart Module'
                    : 'Next Step'}
                </span>
                <ArrowRight className="w-[18px] h-[18px]" />
              </button>
            </div>
          </article>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
