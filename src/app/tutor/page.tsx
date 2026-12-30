'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Brain, Crosshair, Layers, Loader2, RotateCw, ScanEye, Send, Stethoscope } from 'lucide-react';
import { AppFooter, AppHeader } from '@/components/shared/AppShell';
import { ANATOMY_CASES } from '@/lib/cases-data';
import { runLocalTutor } from '@/lib/tutor-engine';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { ChatMessage, UiAction } from '@/lib/types';

const AnatomyCanvas = dynamic(
  () => import('@/components/viewer/AnatomyCanvas').then((m) => m.AnatomyCanvas),
  { ssr: false }
);

const SUGGESTED = [
  'Where is the tumour located?',
  'Explain the function of the frontal lobe.',
  'Show me the LAD blockage.',
  'Enable X-ray mode to see inside.',
  'Show me the ACL tear in the knee.',
  'Explain this surgical procedure step by step.',
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'm-1',
    role: 'user',
    content: 'Where is the tumour located, and which structures does it border?',
  },
  {
    id: 'm-2',
    role: 'assistant',
    content:
      'The glioblastoma tumor core is located in the right superior and middle frontal gyrus, anterior to the precentral sulcus. Its medial edema margin approaches the genu of the corpus callosum, while posteriorly it sits rostral to the primary motor cortex.',
    detail:
      'On T1-weighted post-contrast MRI, note the irregular ring-enhancing rim surrounding a central non-enhancing necrotic core.',
    actions: [
      { label: 'Highlighted: Tumor core', icon: 'focus', isPathology: true },
      { label: 'Camera: Right Frontal', icon: 'camera' },
      { label: 'MRI Slice: 18 / 36', icon: 'slice' },
    ],
  },
];

function ActionIcon({ type }: { type: NonNullable<ChatMessage['actions']>[number]['icon'] }) {
  switch (type) {
    case 'focus':
      return <Crosshair className="w-3.5 h-3.5" />;
    case 'camera':
      return <RotateCw className="w-3.5 h-3.5" />;
    case 'slice':
      return <Layers className="w-3.5 h-3.5" />;
    case 'xray':
      return <ScanEye className="w-3.5 h-3.5" />;
    case 'step':
      return <Stethoscope className="w-3.5 h-3.5" />;
    default:
      return <Brain className="w-3.5 h-3.5" />;
  }
}

export default function TutorPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [providerStatus, setProviderStatus] = useState<{ provider: string; model: string }>({
    provider: 'local',
    model: 'checking…',
  });
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeCaseSlug = useAnatomyStore((s) => s.activeCaseSlug);
  const selectedMesh = useAnatomyStore((s) => s.selectedMesh);
  const mriSliceIndex = useAnatomyStore((s) => s.mriSliceIndex);
  const currentStep = useAnatomyStore((s) => s.currentStep);
  const applyUiAction = useAnatomyStore((s) => s.applyUiAction);

  useEffect(() => {
    fetch('/api/chat')
      .then((r) => r.json())
      .then((d) => setProviderStatus({ provider: d.provider, model: d.model }))
      .catch(() => setProviderStatus({ provider: 'local', model: 'local-fallback' }));
  }, []);

  const activeCase = ANATOMY_CASES[activeCaseSlug];
  const activePart =
    activeCase.parts.find((p) => p.meshName === selectedMesh) ?? activeCase.parts[0];
  const activeScan = activeCase.scans.reduce((best, curr) => {
    return Math.abs(curr.index - mriSliceIndex) < Math.abs(best.index - mriSliceIndex)
      ? curr
      : best;
  }, activeCase.scans[0]);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 50);
  };

  const ask = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    scrollToBottom();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          caseSlug: activeCaseSlug,
          selectedMesh,
          currentStep,
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        reply: string;
        detail?: string;
        actions?: ChatMessage['actions'];
        uiAction?: UiAction;
        provider?: string;
        model?: string;
      };

      if (data.provider && data.model) {
        setProviderStatus({ provider: data.provider, model: data.model });
      }
      if (data.uiAction) {
        applyUiAction(data.uiAction);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          content: data.reply,
          detail: data.detail,
          actions: data.actions,
          uiAction: data.uiAction,
        },
      ]);
    } catch {
      const fallback = runLocalTutor(trimmed, {
        activeCaseSlug,
        selectedMesh,
        currentStep,
      });
      if (fallback.uiAction) applyUiAction(fallback.uiAction);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          content: fallback.reply,
          detail: fallback.detail,
          actions: fallback.actions,
          uiAction: fallback.uiAction,
        },
      ]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const isGroq = providerStatus.provider === 'groq';

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <AppHeader />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-6 items-stretch">
        {/* Left: Live 3D Context & Synchronized Scan */}
        <section className="bg-viewport-bg border border-outline rounded-md p-5 flex flex-col justify-between gap-4 text-on-viewport min-h-[540px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded bg-viewport-surface border border-slate-grey font-mono text-mono-sm text-on-viewport">
                LIVE 3D CONTEXT
              </span>
              <span className="font-headline text-title-md text-on-viewport">
                {activeCase.shortTitle} — {activeCase.diseaseBadge}
              </span>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                activePart.isPathology
                  ? 'bg-pathology-container text-on-pathology-container'
                  : 'bg-primary-container text-on-primary-container'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activePart.isPathology ? 'bg-pathology' : 'bg-primary'
                }`}
                aria-hidden="true"
              />
              <span>Active: {activePart.displayName}</span>
            </span>
          </div>

          <div className="flex-1 min-h-[360px] bg-viewport-surface rounded border border-slate-grey/60 overflow-hidden">
            <AnatomyCanvas compactPins />
          </div>

          <div className="bg-viewport-surface border border-slate-grey/60 rounded p-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeScan.imageUrl}
                alt={activeScan.label}
                className="w-14 h-14 object-cover rounded border border-slate-grey shrink-0"
              />
              <div className="flex flex-col min-w-0">
                <span className="font-mono text-mono-sm text-on-viewport truncate">
                  {activeScan.plane} &bull; Slice {mriSliceIndex} / {activeCase.totalSlices}
                </span>
                <span className="font-body text-body-sm text-secondary truncate">
                  Controlled by AI Tutor uiAction triggers
                </span>
              </div>
            </div>
            <Link
              href={`/workspace?case=${activeCaseSlug}`}
              className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-md shrink-0 hover:opacity-90"
            >
              Full Workspace
            </Link>
          </div>
        </section>

        {/* Right: AI Tutor Chat Panel */}
        <section className="bg-surface-card border border-outline rounded-md flex flex-col overflow-hidden min-h-[540px]">
          <div className="p-4 border-b border-outline flex items-center justify-between gap-3 bg-surface-container-low">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
                <Brain className="w-[18px] h-[18px]" />
              </span>
              <div className="flex flex-col min-w-0">
                <h1 className="font-headline text-title-md text-on-surface">Anatome AI Tutor</h1>
                <span className="font-body text-body-sm text-on-surface-variant truncate">
                  {isGroq
                    ? `Powered by Groq • ${providerStatus.model}`
                    : 'Local fallback (set GROQ_API_KEY in .env.local for GPT-OSS 120B)'}
                </span>
              </div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full font-mono text-mono-sm shrink-0 ${
                isGroq
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-primary-container text-on-primary-container'
              }`}
            >
              {isGroq ? 'GROQ LIVE' : 'LOCAL'}
            </span>
          </div>

          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 max-h-[430px]"
          >
            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="flex flex-col items-end gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">
                    Alex (Student)
                  </span>
                  <div className="max-w-[85%] px-4 py-3 rounded-md bg-primary text-on-primary font-body text-body-md">
                    <p>{m.content}</p>
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex flex-col items-start gap-2">
                  <span className="font-label text-label-sm text-primary">Anatome AI Tutor</span>
                  <div className="max-w-[94%] p-4 rounded-md bg-surface border border-outline flex flex-col gap-3">
                    <p className="font-body text-body-md text-on-surface text-pretty">{m.content}</p>
                    {m.detail && (
                      <p className="font-body text-body-sm text-on-surface-variant">{m.detail}</p>
                    )}
                    {m.actions && m.actions.length > 0 && (
                      <div className="pt-2 border-t border-outline flex flex-wrap gap-2">
                        {m.actions.map((a) => (
                          <span
                            key={a.label}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-mono text-mono-sm ${
                              a.isPathology
                                ? 'bg-pathology-container text-on-pathology-container'
                                : 'bg-primary-container text-on-primary-container'
                            }`}
                          >
                            <ActionIcon type={a.icon} />
                            <span>{a.label}</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {loading && (
              <div className="flex flex-col items-start gap-2">
                <span className="font-label text-label-sm text-primary">Anatome AI Tutor</span>
                <div className="px-4 py-3 rounded-md bg-surface border border-outline inline-flex items-center gap-2 text-on-surface-variant font-body text-body-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span>
                    {isGroq ? 'Thinking with openai/gpt-oss-120b…' : 'Analyzing anatomy context…'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Suggested Prompts */}
          <div className="px-5 py-3 border-t border-outline bg-surface-container-low flex flex-col gap-2">
            <span className="font-label text-label-sm text-on-surface-variant">
              Suggested Questions
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => void ask(q)}
                  className="px-2.5 py-1 rounded-full bg-surface-card border border-outline hover:border-primary disabled:opacity-50 font-label text-label-sm text-on-surface transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-outline bg-surface-card flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              disabled={loading}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a structure, pathology, X-ray mode, or MRI slice..."
              className="flex-1 px-3.5 py-2.5 rounded bg-surface text-on-surface border border-outline font-body text-body-md placeholder:text-slate-grey focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 shrink-0 disabled:opacity-60"
            >
              <span>Ask</span>
              <Send className="w-[17px] h-[17px]" />
            </button>
          </form>
        </section>
      </main>

      <AppFooter subtitle="Anatome Academic Atlas • AI Anatomy Tutor (Groq openai/gpt-oss-120b + Local Fallback)" />
    </div>
  );
}
