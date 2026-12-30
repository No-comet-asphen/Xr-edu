import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BrandMark } from '@/components/shared/BrandMark';
import { CASE_LIST } from '@/lib/cases-data';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Landing Navigation */}
      <header className="bg-surface-card border-b border-outline sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <BrandMark />
            <span className="font-headline text-title-md text-on-surface">Anatome</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Landing navigation">
            <a href="#explore-body" className="font-label text-label-lg text-on-surface-variant hover:text-on-surface transition-colors">
              Explore Anatomy
            </a>
            <a href="#learning-modules" className="font-label text-label-lg text-on-surface-variant hover:text-on-surface transition-colors">
              Learning Modules
            </a>
            <a href="#how-it-works" className="font-label text-label-lg text-on-surface-variant hover:text-on-surface transition-colors">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="px-3.5 py-2 rounded text-on-surface font-label text-label-lg hover:bg-surface-container-low transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/workspace"
              className="px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-10 items-center">
          <div className="flex flex-col gap-6">
            <span className="font-mono text-mono-sm text-primary uppercase tracking-wider">
              Academic 3D Medical Atlas
            </span>
            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
              Understand the Human Body Beyond What You See.
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Explore interactive 3D anatomy, connect MRI and CT scans with real anatomical structures, and understand complex pathologies through guided medical learning.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/workspace"
                className="inline-flex items-center gap-2 px-6 py-3 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity"
              >
                <span>Explore Anatomy</span>
                <ArrowRight className="w-[18px] h-[18px]" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-6 py-3 rounded bg-surface-card border border-outline text-on-surface font-label text-label-lg hover:bg-surface-container-low transition-colors"
              >
                <span>Discover How It Works</span>
              </a>
            </div>

            <div className="pt-4 border-t border-outline grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <span className="block font-headline text-headline-sm text-on-surface tabular-nums">3D + MRI</span>
                <span className="font-body text-body-sm text-on-surface-variant">Slice-locked models</span>
              </div>
              <div>
                <span className="block font-headline text-headline-sm text-on-surface tabular-nums">22</span>
                <span className="font-body text-body-sm text-on-surface-variant">Annotated structures</span>
              </div>
              <div>
                <span className="block font-headline text-headline-sm text-on-surface tabular-nums">9 Steps</span>
                <span className="font-body text-body-sm text-on-surface-variant">Guided procedures</span>
              </div>
            </div>
          </div>

          {/* Hero Workstation Preview */}
          <div className="bg-viewport-bg rounded-lg border border-outline p-5 flex flex-col gap-4 text-on-viewport shadow-ambient">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-mono-sm text-secondary">INTERACTIVE WORKSTATION PREVIEW</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pathology-container text-on-pathology-container font-label text-label-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-pathology" aria-hidden="true" />
                <span>Glioblastoma Core</span>
              </span>
            </div>
            <div className="aspect-[4/3] rounded overflow-hidden bg-viewport-surface border border-slate-grey/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero_brain_3d.jpg"
                alt="3D human brain anatomical illustration highlighting cortical lobes and frontal glioblastoma"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between font-mono text-mono-sm text-secondary">
              <span>Frontal Lobe &bull; T1+C Axial Slice 18/36</span>
              <Link href="/workspace?case=brain" className="text-on-viewport hover:underline">
                Launch Viewer &rarr;
              </Link>
            </div>
          </div>
        </section>

        {/* Explore the human body */}
        <section id="explore-body" className="bg-surface-card border-y border-outline py-16">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex flex-col gap-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex flex-col gap-2 max-w-2xl">
                <h2 className="font-headline text-headline-lg text-on-surface">Explore the human body</h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Begin with three high-yield clinical cases spanning neuroanatomy, cardiovascular pathology, and musculoskeletal orthopedics.
                </p>
              </div>
              <Link href="/cases" className="font-label text-label-lg text-primary hover:underline">
                Browse Case Library &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {CASE_LIST.map((c) => (
                <Link
                  key={c.slug}
                  href={`/workspace?case=${c.slug}`}
                  className="group bg-surface border border-outline rounded-md overflow-hidden hover:border-primary transition-colors"
                >
                  <div className="aspect-[4/3] border-b border-outline overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={c.cardImage}
                      alt={`${c.shortTitle} anatomy with ${c.diseaseName}`}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-surface-enter"
                    />
                  </div>
                  <div className="p-5 flex flex-col gap-1">
                    <span className="font-mono text-mono-sm text-on-pathology-container uppercase">
                      {c.diseaseBadge}
                    </span>
                    <h3 className="font-headline text-title-md text-on-surface">{c.shortTitle}</h3>
                    <p className="font-body text-body-sm text-on-surface-variant line-clamp-2">
                      {c.diseaseSummary}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive 3D Anatomy + Medical Imaging */}
        <section id="how-it-works" className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="bg-viewport-bg border border-outline rounded-md p-6 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/mri/brain/axial_t1ce_gbm.jpg"
              alt="Axial T1-weighted MRI slice synchronized with 3D brain"
              className="w-full max-w-[360px] aspect-square object-contain rounded"
            />
          </div>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <span className="font-mono text-mono-sm text-primary uppercase">Interactive 3D Anatomy</span>
              <h2 className="font-headline text-headline-lg text-on-surface">
                Understand medical imaging through 3D spatial correlation
              </h2>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                Selecting any anatomical structure in 3D automatically highlights its clinical notes and synchronizes the exact axial or sagittal MRI/CT slice—bridging textbook anatomy with diagnostic radiology.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded bg-surface-card border border-outline flex flex-col gap-1">
                <span className="font-headline text-title-md text-on-surface">X-ray &amp; Isolation Modes</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Inspect deep structures beneath cortical layers without visual clutter.
                </span>
              </div>
              <div className="p-4 rounded bg-surface-card border border-outline flex flex-col gap-1">
                <span className="font-headline text-title-md text-on-surface">Controlled Pathology Cues</span>
                <span className="font-body text-body-sm text-on-surface-variant">
                  Abnormal findings are isolated in coral-red against natural tissue tones.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Guided Surgical Learning & AI Anatomy Tutor */}
        <section id="learning-modules" className="bg-surface-card border-y border-outline py-16">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="p-8 rounded-md bg-surface border border-outline flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-mono-sm text-primary uppercase">Guided Surgical Learning</span>
                <h3 className="font-headline text-headline-md text-on-surface">Step-by-step operative anatomy</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Walk through Craniotomy &amp; Tumour Resection, Coronary Angioplasty &amp; Stenting, and Arthroscopic ACL Reconstruction with focused anatomical landmarks at every stage.
                </p>
              </div>
              <Link href="/procedures" className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:underline">
                <span>Explore Surgical Procedures</span>
                <ArrowRight className="w-[18px] h-[18px]" />
              </Link>
            </div>

            <div className="p-8 rounded-md bg-surface border border-outline flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-2">
                <span className="font-mono text-mono-sm text-primary uppercase">Learn With an AI Anatomy Tutor</span>
                <h3 className="font-headline text-headline-md text-on-surface">Context-aware clinical explanations</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Ask targeted questions about tumor margins, vascular territories, or surgical steps—and watch the tutor highlight structures and sync MRI slices in real time.
                </p>
              </div>
              <Link href="/tutor" className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:underline">
                <span>Open AI Anatomy Tutor</span>
                <ArrowRight className="w-[18px] h-[18px]" />
              </Link>
            </div>
          </div>
        </section>

        {/* Why Students Choose Anatome */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 flex flex-col gap-8">
          <h2 className="font-headline text-headline-lg text-on-surface">Why students choose Anatome</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-outline pt-8">
            <div className="flex flex-col gap-2">
              <h3 className="font-headline text-title-md text-on-surface">Calm, studio-grade legibility</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Warm ivory paper surfaces and scientific typography built for multi-hour clerkship and board prep sessions.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="font-headline text-title-md text-on-surface">2D-to-3D radiological fluency</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Connect cross-sectional grayscale MRI/CT slices directly to 3D spatial orientation without mental guesswork.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="font-headline text-title-md text-on-surface">Clinical pathology focus</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Every module pairs normal anatomy with real clinical pathology and the surgical workflow used to treat it.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-surface-card border-t border-outline mt-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="font-body text-body-sm text-on-surface-variant">
            Anatome &bull; 3D Interactive Anatomy &amp; Pathology Learning Platform
          </span>
          <span className="font-body text-body-sm text-on-surface-variant text-center sm:text-right">
            Educational and prototyping purposes only. Not intended for clinical diagnosis, treatment planning or patient care.
          </span>
        </div>
      </footer>
    </div>
  );
}
