'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, FileImage, ZoomIn, ZoomOut } from 'lucide-react';
import { ANATOMY_CASES } from '@/lib/cases-data';
import { useAnatomyStore } from '@/store/useAnatomyStore';

export function MriSliceViewer() {
  const activeCaseSlug = useAnatomyStore((s) => s.activeCaseSlug);
  const selectedMesh = useAnatomyStore((s) => s.selectedMesh);
  const mriSliceIndex = useAnatomyStore((s) => s.mriSliceIndex);
  const slicePlaneVisible = useAnatomyStore((s) => s.slicePlaneVisible);
  const setMriSlice = useAnatomyStore((s) => s.setMriSlice);
  const toggleSlicePlane = useAnatomyStore((s) => s.toggleSlicePlane);

  const [collapsed, setCollapsed] = useState(false);
  const [imgZoom, setImgZoom] = useState(1);

  const activeCase = ANATOMY_CASES[activeCaseSlug];
  const selectedPart = activeCase.parts.find((p) => p.meshName === selectedMesh);

  // Pick closest available representative scan image for the active slice number
  const activeScan = activeCase.scans.reduce((best, curr) => {
    return Math.abs(curr.index - mriSliceIndex) < Math.abs(best.index - mriSliceIndex)
      ? curr
      : best;
  }, activeCase.scans[0]);

  return (
    <section
      className="bg-viewport-surface border-t border-slate-grey/50 px-4 lg:px-6 py-3.5"
      aria-label="Synchronized MRI and CT Viewer"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <FileImage className="w-[18px] h-[18px] text-secondary shrink-0" />
          <h2 className="font-headline text-title-md text-on-viewport">Integrated MRI / CT Viewer</h2>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-mono text-mono-sm">
            SYNC: {selectedPart?.displayName ?? activeCase.shortTitle}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline font-mono text-mono-sm text-secondary">
            {activeScan.plane} &bull; {activeCase.scanModality}
          </span>
          <button
            type="button"
            onClick={() => toggleSlicePlane()}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-label text-label-sm transition-colors ${
              slicePlaneVisible
                ? 'border-secondary bg-primary text-on-primary'
                : 'border-slate-grey text-on-viewport hover:bg-viewport-bg'
            }`}
            title="Show/hide slice plane in 3D view"
          >
            {slicePlaneVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>3D Plane</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-grey text-on-viewport hover:bg-primary font-label text-label-sm transition-colors"
          >
            {collapsed ? 'Expand' : 'Collapse'}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="grid grid-cols-1 md:grid-cols-[176px_1fr] gap-4 items-center">
          {/* Grayscale Medical Scan Preview */}
          <div className="relative bg-viewport-bg border border-slate-grey/70 rounded p-1.5 flex items-center justify-center aspect-square max-w-[176px] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeScan.imageUrl}
              alt={activeScan.label}
              style={{ transform: `scale(${imgZoom})` }}
              className="w-full h-full object-contain rounded-sm transition-transform duration-state-change"
            />
            <span className="absolute top-2 left-2 font-mono text-[11px] text-secondary bg-viewport-bg/80 px-1 rounded">
              R
            </span>
            <span className="absolute top-2 right-2 font-mono text-[11px] text-secondary bg-viewport-bg/80 px-1 rounded">
              L
            </span>
            {activeScan.isRealPatientAsset && (
              <span className="absolute bottom-2 left-2 right-2 text-center font-mono text-[10px] text-on-primary-container bg-primary-container/90 px-1.5 py-0.5 rounded truncate">
                Provided Clinical MRI
              </span>
            )}
          </div>

          {/* Slice Controls & Telemetry */}
          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMriSlice(mriSliceIndex - 1)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded border border-slate-grey text-on-viewport hover:bg-primary transition-colors"
                  aria-label="Previous slice"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono text-mono-md text-on-viewport tabular-nums px-1">
                  Slice {mriSliceIndex} / {activeCase.totalSlices}
                </span>
                <button
                  type="button"
                  onClick={() => setMriSlice(mriSliceIndex + 1)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded border border-slate-grey text-on-viewport hover:bg-primary transition-colors"
                  aria-label="Next slice"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {activeCase.scans.map((scan) => (
                  <button
                    key={scan.label}
                    type="button"
                    onClick={() => setMriSlice(scan.index)}
                    className={`px-2 py-1 rounded border font-mono text-[11px] transition-colors ${
                      activeScan.label === scan.label
                        ? 'border-secondary bg-primary text-on-primary'
                        : 'border-slate-grey/70 text-secondary hover:text-on-viewport'
                    }`}
                  >
                    {scan.plane} S{scan.index}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setImgZoom((z) => Math.min(2, +(z + 0.25).toFixed(2)))}
                  className="inline-flex items-center justify-center w-7 h-7 rounded border border-slate-grey text-on-viewport hover:bg-primary"
                  aria-label="Zoom scan in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setImgZoom((z) => Math.max(1, +(z - 0.25).toFixed(2)))}
                  className="inline-flex items-center justify-center w-7 h-7 rounded border border-slate-grey text-on-viewport hover:bg-primary"
                  aria-label="Zoom scan out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <input
              type="range"
              min={1}
              max={activeCase.totalSlices}
              value={mriSliceIndex}
              onChange={(e) => setMriSlice(Number(e.target.value))}
              aria-label="MRI or CT slice navigation"
              className="slice-range w-full cursor-pointer"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-0.5">
              <div>
                <span className="block font-label text-label-sm text-secondary">Modality</span>
                <span className="font-mono text-mono-sm text-on-viewport">{activeCase.scanModality}</span>
              </div>
              <div>
                <span className="block font-label text-label-sm text-secondary">Thickness</span>
                <span className="font-mono text-mono-sm text-on-viewport tabular-nums">{activeCase.scanThickness}</span>
              </div>
              <div>
                <span className="block font-label text-label-sm text-secondary">Window / Level</span>
                <span className="font-mono text-mono-sm text-on-viewport tabular-nums">{activeCase.scanWindowLevel}</span>
              </div>
              <div>
                <span className="block font-label text-label-sm text-secondary">Correlation</span>
                <span className="font-mono text-mono-sm text-secondary truncate block">
                  {selectedPart?.displayName ?? 'Overview'}
                </span>
              </div>
            </div>

            <p className="font-body text-[13px] text-secondary/90 leading-snug">
              {activeScan.note}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
