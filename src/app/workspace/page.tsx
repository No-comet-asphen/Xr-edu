'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Focus,
  Layers,
  Maximize2,
  MessageSquare,
  RotateCw,
  ScanEye,
  Search,
  Stethoscope,
  Tag,
  ZoomIn,
  ZoomOut,
  Crosshair,
} from 'lucide-react';
import { BrandMark } from '@/components/shared/BrandMark';
import { MriSliceViewer } from '@/components/mri/MriSliceViewer';
import type { AnatomyCanvasHandle } from '@/components/viewer/AnatomyCanvas';
import { ANATOMY_CASES } from '@/lib/cases-data';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { CaseSlug } from '@/lib/types';

const AnatomyCanvas = dynamic(
  () => import('@/components/viewer/AnatomyCanvas').then((m) => m.AnatomyCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex items-center justify-center bg-viewport-bg text-secondary font-mono text-mono-sm">
        Initializing WebGL 3D Viewport…
      </div>
    ),
  }
);

function WorkspaceInner() {
  const searchParams = useSearchParams();
  const canvasRef = useRef<AnatomyCanvasHandle | null>(null);
  const [rightTab, setRightTab] = useState<'anatomy' | 'pathology' | 'procedure'>('anatomy');
  const [structureQuery, setStructureQuery] = useState('');
  const [mobilePanel, setMobilePanel] = useState<'none' | 'left' | 'right'>('none');

  const activeCaseSlug = useAnatomyStore((s) => s.activeCaseSlug);
  const selectedMesh = useAnatomyStore((s) => s.selectedMesh);
  const mriSliceIndex = useAnatomyStore((s) => s.mriSliceIndex);
  const currentStep = useAnatomyStore((s) => s.currentStep);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const isolateMode = useAnatomyStore((s) => s.isolateMode);
  const labelsVisible = useAnatomyStore((s) => s.labelsVisible);
  const activeVariantId = useAnatomyStore((s) => s.activeVariantId);

  const loadCase = useAnatomyStore((s) => s.loadCase);
  const selectMesh = useAnatomyStore((s) => s.selectMesh);
  const goToProcedureStep = useAnatomyStore((s) => s.goToProcedureStep);
  const toggleXRayMode = useAnatomyStore((s) => s.toggleXRayMode);
  const toggleIsolateMode = useAnatomyStore((s) => s.toggleIsolateMode);
  const toggleLabelsVisible = useAnatomyStore((s) => s.toggleLabelsVisible);
  const setVariant = useAnatomyStore((s) => s.setVariant);

  useEffect(() => {
    const param = searchParams.get('case');
    if (param === 'brain' || param === 'heart' || param === 'knee') {
      loadCase(param as CaseSlug);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const activeCase = ANATOMY_CASES[activeCaseSlug];
  const selectedPart =
    activeCase.parts.find((p) => p.meshName === selectedMesh) ??
    activeCase.parts.find((p) => p.isPathology) ??
    activeCase.parts[0];
  const filteredParts = activeCase.parts.filter((p) =>
    p.displayName.toLowerCase().includes(structureQuery.toLowerCase())
  );

  const handleFullscreen = () => {
    if (typeof document !== 'undefined' && document.documentElement.requestFullscreen) {
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Mobile Top Bar */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-surface-card border-b border-outline sticky top-0 z-30">
        <Link href="/" className="flex items-center gap-2">
          <BrandMark />
          <span className="font-headline text-title-md text-on-surface">Anatome</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobilePanel((p) => (p === 'left' ? 'none' : 'left'))}
            className="px-2.5 py-1.5 rounded border border-outline bg-surface text-on-surface font-label text-label-sm"
          >
            Structures
          </button>
          <button
            type="button"
            onClick={() => setMobilePanel((p) => (p === 'right' ? 'none' : 'right'))}
            className="px-2.5 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm"
          >
            Notes
          </button>
        </div>
      </header>

      {/* Workstation 3-Part Split Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[276px_1fr_344px] lg:h-screen lg:overflow-hidden">
        {/* LEFT SIDEBAR: Navigation, Organ Selector & Structure List */}
        <aside
          className={`${
            mobilePanel === 'left' ? 'flex' : 'hidden'
          } lg:flex flex-col bg-surface-card border-r border-outline lg:h-screen overflow-hidden`}
        >
          <div className="p-4 border-b border-outline flex flex-col gap-3 shrink-0">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5">
                <BrandMark />
                <span className="font-headline text-title-md text-on-surface">Anatome</span>
              </Link>
              <span className="font-mono text-mono-sm text-on-surface-variant px-2 py-0.5 rounded bg-surface-container-low">
                3D ATLAS
              </span>
            </div>
            <Link
              href="/cases"
              className="inline-flex items-center gap-1.5 font-label text-label-md text-primary hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Cases</span>
            </Link>
          </div>

          {/* Organ Selector */}
          <div className="p-4 border-b border-outline flex flex-col gap-2.5 shrink-0">
            <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
              Active Case
            </span>
            <div
              className="grid grid-cols-3 gap-1.5 p-1 rounded bg-surface-container-low border border-outline"
              role="group"
              aria-label="Select organ case"
            >
              {(['brain', 'heart', 'knee'] as CaseSlug[]).map((slug) => (
                <button
                  key={slug}
                  type="button"
                  onClick={() => loadCase(slug)}
                  className={
                    activeCaseSlug === slug
                      ? 'py-1.5 px-2 rounded-sm bg-primary text-on-primary font-label text-label-md capitalize transition-colors duration-state-change'
                      : 'py-1.5 px-2 rounded-sm text-on-surface-variant hover:text-on-surface font-label text-label-md capitalize transition-colors duration-state-change'
                  }
                >
                  {slug}
                </button>
              ))}
            </div>

            {/* Pathology Banner */}
            <div className="p-2.5 rounded bg-pathology-container border border-outline flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-pathology shrink-0" aria-hidden="true" />
                <span className="font-label text-label-md text-on-pathology-container truncate">
                  {activeCase.diseaseBadge}
                </span>
              </div>
              <span className="font-mono text-mono-sm text-on-pathology-container shrink-0">PATH</span>
            </div>

            {/* Model Variant Switcher (uses ALL 8 real GLB assets) */}
            {activeCase.variants.length > 1 && (
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-wide flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  3D Mesh Variant
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {activeCase.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVariant(v.id)}
                      className={`px-2 py-1 rounded border font-label text-[11px] leading-tight text-center transition-colors ${
                        activeVariantId === v.id
                          ? 'border-primary bg-primary-container text-on-primary-container'
                          : 'border-outline bg-surface text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Search */}
          <div className="p-4 pb-2 shrink-0">
            <label className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-grey absolute left-3 pointer-events-none" />
              <input
                type="search"
                value={structureQuery}
                onChange={(e) => setStructureQuery(e.target.value)}
                placeholder="Search anatomical structures..."
                className="w-full pl-9 pr-3 py-2 rounded bg-surface text-on-surface border border-outline font-body text-body-sm placeholder:text-slate-grey focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
          </div>

          {/* Structure List */}
          <div
            className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-1"
            role="listbox"
            aria-label="Anatomical structures"
          >
            {filteredParts.map((part) => {
              const active = selectedPart.meshName === part.meshName;
              const cls = active
                ? part.isPathology
                  ? 'bg-pathology-container text-on-pathology-container border-pathology'
                  : 'bg-primary-container text-on-primary-container border-primary'
                : 'bg-surface-card text-on-surface border-transparent hover:bg-surface-container-low';
              return (
                <button
                  key={part.meshName}
                  type="button"
                  onClick={() => {
                    selectMesh(part.meshName);
                    setRightTab('anatomy');
                  }}
                  className={`w-full text-left px-3 py-2 rounded border flex items-center justify-between gap-2 transition-colors duration-state-change ${cls}`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        part.isPathology ? 'bg-pathology' : 'bg-secondary'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-md truncate">{part.displayName}</span>
                  </span>
                  <span
                    className={`font-mono text-mono-sm shrink-0 ${
                      part.isPathology ? 'text-on-pathology-container' : 'text-on-surface-variant'
                    }`}
                  >
                    {part.isPathology ? 'PATH' : `S${part.linkedMriSlice}`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Links */}
          <div className="p-4 border-t border-outline flex flex-col gap-2 bg-surface-container-low shrink-0">
            <Link
              href="/tutor"
              className="flex items-center justify-between px-3 py-2 rounded bg-surface-card border border-outline hover:border-primary transition-colors"
            >
              <span className="flex items-center gap-2 font-label text-label-md text-on-surface">
                <MessageSquare className="w-[17px] h-[17px] text-primary" />
                <span>Ask AI Anatomy Tutor</span>
              </span>
              <ArrowRight className="w-4 h-4 text-on-surface-variant" />
            </Link>
            <Link
              href="/procedures"
              className="flex items-center justify-between px-3 py-2 rounded bg-surface-card border border-outline hover:border-primary transition-colors"
            >
              <span className="flex items-center gap-2 font-label text-label-md text-on-surface">
                <Stethoscope className="w-[17px] h-[17px] text-primary" />
                <span>Surgical Procedure</span>
              </span>
              <ArrowRight className="w-4 h-4 text-on-surface-variant" />
            </Link>
          </div>
        </aside>

        {/* CENTRAL WORKSPACE: Dominant 3D WebGL Viewer + Integrated MRI/CT Panel */}
        <main className="flex flex-col bg-viewport-bg text-on-viewport min-w-0 lg:h-screen overflow-y-auto viewport-scroll">
          {/* 3D Viewport Area */}
          <section className="relative flex-1 min-h-[460px] flex flex-col justify-between overflow-hidden">
            {/* Top Status Overlay */}
            <div className="absolute top-0 left-0 right-0 z-20 p-4 lg:px-6 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="px-2.5 py-1 rounded bg-viewport-surface/95 border border-slate-grey/70 font-mono text-mono-sm text-on-viewport">
                  {activeCase.code}
                </span>
                <h1 className="font-headline text-headline-sm text-on-viewport drop-shadow">
                  {activeCase.title}
                </h1>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-viewport-surface/95 border border-slate-grey/70 font-label text-label-sm text-on-viewport">
                {xrayMode
                  ? 'X-Ray Translucent'
                  : isolateMode
                    ? 'Isolation Mode'
                    : 'Surface Render'}
              </span>
            </div>

            {/* Real Interactive 3D Canvas */}
            <div className="w-full h-full min-h-[460px]">
              <AnatomyCanvas ref={canvasRef} />
            </div>

            {/* Bottom Toolbar */}
            <div className="absolute bottom-0 left-0 right-0 z-20 p-4 lg:px-6 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
              <div
                className="pointer-events-auto inline-flex flex-wrap items-center gap-1 p-1.5 rounded-md bg-viewport-surface/95 border border-slate-grey/80 shadow-ambient"
                role="toolbar"
                aria-label="3D viewer controls"
              >
                <button
                  type="button"
                  onClick={() => canvasRef.current?.rotateStep()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-on-viewport hover:bg-primary font-label text-label-md transition-colors"
                  title="Rotate"
                >
                  <RotateCw className="w-4 h-4" />
                  <span className="hidden sm:inline">Rotate</span>
                </button>
                <button
                  type="button"
                  onClick={() => canvasRef.current?.zoomBy(0.82)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-on-viewport hover:bg-primary transition-colors"
                  aria-label="Zoom in"
                  title="Zoom in"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => canvasRef.current?.zoomBy(1.22)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-on-viewport hover:bg-primary transition-colors"
                  aria-label="Zoom out"
                  title="Zoom out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => canvasRef.current?.reset()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-on-viewport hover:bg-primary font-label text-label-md transition-colors"
                  title="Reset camera"
                >
                  <Crosshair className="w-4 h-4" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
                <span className="w-px h-5 bg-slate-grey mx-0.5" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => toggleXRayMode()}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                    xrayMode ? 'bg-primary text-on-primary' : 'text-on-viewport hover:bg-primary'
                  }`}
                >
                  <ScanEye className="w-4 h-4" />
                  <span>X-ray</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleIsolateMode()}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                    isolateMode ? 'bg-primary text-on-primary' : 'text-on-viewport hover:bg-primary'
                  }`}
                >
                  <Focus className="w-4 h-4" />
                  <span>Isolate</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleLabelsVisible()}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm font-label text-label-md transition-colors ${
                    labelsVisible ? 'bg-primary text-on-primary' : 'text-on-viewport hover:bg-primary'
                  }`}
                >
                  <Tag className="w-4 h-4" />
                  <span>Labels</span>
                </button>
                <button
                  type="button"
                  onClick={handleFullscreen}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-on-viewport hover:bg-primary transition-colors"
                  aria-label="Fullscreen"
                  title="Fullscreen"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>

              <p className="hidden xl:block font-mono text-mono-sm text-secondary bg-viewport-bg/80 px-2.5 py-1 rounded">
                Drag to orbit &bull; Scroll to zoom &bull; Click pin to sync scan
              </p>
            </div>
          </section>

          {/* Synchronized Bottom MRI/CT Viewer */}
          <MriSliceViewer />
        </main>

        {/* RIGHT SIDEBAR: Contextual Learning Panel */}
        <aside
          className={`${
            mobilePanel === 'right' ? 'flex' : 'hidden'
          } lg:flex flex-col bg-surface-card border-l border-outline lg:h-screen overflow-hidden`}
        >
          {/* Tabs */}
          <div className="px-4 pt-3 border-b border-outline shrink-0">
            <div role="tablist" aria-label="Contextual learning sections" className="grid grid-cols-3">
              {(['anatomy', 'pathology', 'procedure'] as const).map((tab) => (
                <button
                  key={tab}
                  role="tab"
                  aria-selected={rightTab === tab}
                  onClick={() => setRightTab(tab)}
                  className={`py-2.5 text-center border-b-2 font-label text-label-lg capitalize transition-colors ${
                    rightTab === tab
                      ? 'border-primary text-primary'
                      : 'border-transparent text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Anatomy Tab */}
          {rightTab === 'anatomy' && (
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                      selectedPart.isPathology
                        ? 'bg-pathology-container text-on-pathology-container'
                        : 'bg-secondary-container text-on-secondary-container'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        selectedPart.isPathology ? 'bg-pathology' : 'bg-primary'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{selectedPart.isPathology ? 'Pathology Highlighted' : 'Normal Anatomy'}</span>
                  </span>
                  <span className="font-mono text-mono-sm text-primary">
                    Slice {mriSliceIndex} / {activeCase.totalSlices}
                  </span>
                </div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  {selectedPart.displayName}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  {selectedPart.description}
                </p>
              </div>

              <dl className="flex flex-col gap-4 border-t border-outline pt-4">
                <div className="flex flex-col gap-1">
                  <dt className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Anatomical Location
                  </dt>
                  <dd className="font-body text-body-md text-on-surface">{selectedPart.location}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Clinical Function / Impact
                  </dt>
                  <dd className="font-body text-body-md text-on-surface">
                    {selectedPart.clinicalFunction}
                  </dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="font-label text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Related Pathology
                  </dt>
                  <dd className="font-body text-body-md text-on-pathology-container bg-pathology-container px-3 py-2 rounded">
                    {selectedPart.relatedPathology}
                  </dd>
                </div>
              </dl>

              <div className="mt-auto pt-4 border-t border-outline flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setRightTab('procedure')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity"
                >
                  <span>Study Surgical Approach</span>
                  <ArrowRight className="w-[18px] h-[18px]" />
                </button>
                <p className="text-[11px] font-body text-on-surface-variant text-center">
                  Educational prototype only. Not for clinical diagnosis.
                </p>
              </div>
            </div>
          )}

          {/* Pathology Tab */}
          {rightTab === 'pathology' && (
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
              <div className="p-3.5 rounded bg-pathology-container border border-outline flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-on-pathology-container uppercase">
                  Primary Case Pathology
                </span>
                <h3 className="font-headline text-title-md text-on-pathology-container">
                  {activeCase.diseaseName}
                </h3>
                <p className="font-body text-body-sm text-on-pathology-container">
                  {activeCase.diseaseSummary}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <h4 className="font-headline text-title-md text-on-surface">Radiological Hallmarks</h4>
                <ul className="flex flex-col gap-2 font-body text-body-sm text-on-surface-variant list-disc pl-4">
                  {activeCase.radiologicalHallmarks.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>

              {activeCase.scanNote && (
                <div className="p-3 rounded bg-surface-container-low border border-outline font-body text-[13px] text-on-surface-variant">
                  {activeCase.scanNote}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const p = activeCase.parts.find((x) => x.isPathology);
                  if (p) selectMesh(p.meshName);
                  toggleXRayMode(true);
                }}
                className="mt-auto w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-pathology text-on-pathology font-label text-label-lg hover:opacity-90"
              >
                <ScanEye className="w-4 h-4" />
                <span>Isolate Pathology in X-Ray</span>
              </button>
            </div>
          )}

          {/* Procedure Tab */}
          {rightTab === 'procedure' && (
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
              <div>
                <h3 className="font-headline text-title-md text-on-surface">
                  {activeCase.procedureTitle}
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant mt-1">
                  {activeCase.procedureSubtitle}
                </p>
              </div>
              <ol className="flex flex-col gap-3">
                {activeCase.procedureSteps.map((step) => {
                  const active = currentStep === step.stepOrder;
                  return (
                    <li key={step.stepOrder}>
                      <button
                        type="button"
                        onClick={() => goToProcedureStep(step.stepOrder)}
                        className={`w-full text-left p-3 rounded border flex flex-col gap-1 transition-colors ${
                          active
                            ? 'bg-primary-container border-primary text-on-primary-container'
                            : 'bg-surface border-outline hover:border-secondary text-on-surface'
                        }`}
                      >
                        <span className="font-mono text-mono-sm text-primary">
                          STEP 0{step.stepOrder}
                        </span>
                        <span className="font-headline text-title-md">{step.title}</span>
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {step.summary}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <Link
                href="/procedures"
                className="mt-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
              >
                <span>Open Full Procedure Guide</span>
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface font-mono text-mono-md">
          Loading Anatome 3D Workspace…
        </div>
      }
    >
      <WorkspaceInner />
    </Suspense>
  );
}
