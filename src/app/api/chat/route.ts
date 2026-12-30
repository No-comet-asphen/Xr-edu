import { NextRequest, NextResponse } from 'next/server';
import { ANATOMY_CASES } from '@/lib/cases-data';
import { runLocalTutor } from '@/lib/tutor-engine';
import { CaseSlug, ChatMessage, UiAction } from '@/lib/types';

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';

// Vercel Hobby (free tier) serverless configuration
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'highlight_mesh',
      description:
        'Highlight and focus an anatomical structure or pathology in the 3D viewport and jump the 2D scan viewer to its correlated slice. Use exact mesh_name values from the case list.',
      parameters: {
        type: 'object',
        properties: {
          case_slug: { type: 'string', enum: ['brain', 'heart', 'knee'] },
          mesh_name: {
            type: 'string',
            description:
              'Exact mesh_name e.g. frontal_lobe, parietal_lobe, temporal_lobe, cerebellum, brainstem, corpus_callosum, tumor_core, left_ventricle, right_ventricle, left_atrium, right_atrium, aorta, pulmonary_artery, mitral_valve, lad_blockage, femur, tibia, patella, medial_meniscus, lateral_meniscus, pcl, acl_tear',
          },
          slice_index: { type: 'number' },
        },
        required: ['mesh_name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'jump_to_mri_slice',
      description: 'Jump the synchronized 2D MRI/CT slice viewer to a specific slice index.',
      parameters: {
        type: 'object',
        properties: {
          slice_index: { type: 'number' },
        },
        required: ['slice_index'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'go_to_procedure_step',
      description: 'Move the surgical procedure walkthrough to step 1, 2, or 3.',
      parameters: {
        type: 'object',
        properties: {
          case_slug: { type: 'string', enum: ['brain', 'heart', 'knee'] },
          step_order: { type: 'number', minimum: 1, maximum: 3 },
        },
        required: ['step_order'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'toggle_xray',
      description: 'Enable or disable translucent X-ray mode in the 3D viewport.',
      parameters: {
        type: 'object',
        properties: {
          enabled: { type: 'boolean' },
        },
        required: ['enabled'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'switch_case',
      description: 'Switch the active 3D organ case between brain, heart, and knee.',
      parameters: {
        type: 'object',
        properties: {
          case_slug: { type: 'string', enum: ['brain', 'heart', 'knee'] },
        },
        required: ['case_slug'],
      },
    },
  },
];

type ActionBadge = NonNullable<ChatMessage['actions']>[number];

function buildActionBadges(uiAction: UiAction | undefined, fallbackCaseSlug: CaseSlug): ActionBadge[] {
  if (!uiAction) return [];
  const badges: ActionBadge[] = [];

  if (uiAction.type === 'switch_case') {
    const c = ANATOMY_CASES[uiAction.case_slug];
    if (c) badges.push({ label: `Loaded Case: ${c.slug}`, icon: 'case' });
    return badges;
  }

  if (uiAction.type === 'toggle_xray') {
    badges.push({
      label: uiAction.enabled ? 'X-Ray Enabled' : 'Surface Render',
      icon: 'xray',
    });
    return badges;
  }

  if (uiAction.type === 'jump_to_mri_slice') {
    const c = ANATOMY_CASES[fallbackCaseSlug];
    badges.push({
      label: `${c.scanOrientation.split(' ')[0]} Slice: ${uiAction.slice_index} / ${c.totalSlices}`,
      icon: 'slice',
    });
    return badges;
  }

  if (uiAction.type === 'go_to_procedure_step') {
    const slug = uiAction.case_slug ?? fallbackCaseSlug;
    const c = ANATOMY_CASES[slug];
    if (uiAction.case_slug && uiAction.case_slug !== fallbackCaseSlug) {
      badges.push({ label: `Loaded Case: ${c.slug}`, icon: 'case' });
    }
    const step = c.procedureSteps.find((s) => s.stepOrder === uiAction.step_order);
    if (step) {
      badges.push({ label: `Step 0${step.stepOrder}: ${step.title}`, icon: 'step' });
      badges.push({ label: `Slice: ${step.linkedMriSlice} / ${c.totalSlices}`, icon: 'slice' });
    }
    return badges;
  }

  if (uiAction.type === 'highlight_mesh') {
    const slug = uiAction.case_slug ?? fallbackCaseSlug;
    const c = ANATOMY_CASES[slug];
    if (uiAction.case_slug && uiAction.case_slug !== fallbackCaseSlug) {
      badges.push({ label: `Loaded Case: ${c.slug}`, icon: 'case' });
    }
    const part = c.parts.find((p) => p.meshName === uiAction.mesh_name);
    if (part) {
      badges.push({
        label: `Highlighted: ${part.displayName}`,
        icon: 'focus',
        isPathology: part.isPathology,
      });
      const slice = typeof uiAction.slice_index === 'number' ? uiAction.slice_index : part.linkedMriSlice;
      badges.push({
        label: `${c.scanOrientation.split(' ')[0]} Slice: ${slice} / ${c.totalSlices}`,
        icon: 'slice',
      });
    }
  }

  return badges;
}

function buildSystemPrompt(activeCaseSlug: CaseSlug, selectedMesh: string | null, currentStep: number): string {
  const catalog = Object.values(ANATOMY_CASES)
    .map((c) => {
      const parts = c.parts
        .map(
          (p) =>
            `  - ${p.meshName} (${p.displayName}${p.isPathology ? ', PATHOLOGY' : ''}, slice ${p.linkedMriSlice}/${c.totalSlices}): ${p.location} ${p.clinicalFunction} Pathology note: ${p.relatedPathology}`
        )
        .join('\n');
      const steps = c.procedureSteps
        .map(
          (s) =>
            `  - Step ${s.stepOrder}: ${s.title} (focus: ${s.focusMeshName}, slice ${s.linkedMriSlice}): ${s.summary} Safety: ${s.safetyNote}`
        )
        .join('\n');
      return `CASE "${c.slug}" — ${c.title}\nDisease: ${c.diseaseName} — ${c.diseaseSummary}\nImaging: ${c.scanModality}, ${c.scanOrientation}, ${c.totalSlices} slices\nStructures:\n${parts}\nProcedure (${c.procedureTitle}):\n${steps}`;
    })
    .join('\n\n');

  return [
    'You are the Anatome AI Tutor, a calm, precise medical education assistant teaching medical students using an interactive 3D anatomy & MRI/CT workstation.',
    'Disclaimer: Strictly educational and prototyping purposes only. Not for clinical diagnosis, treatment planning, or patient care.',
    `Current viewer state: activeCase="${activeCaseSlug}", selectedMesh="${selectedMesh ?? 'none'}", procedureStep=${currentStep}.`,
    'Whenever the student asks to locate, inspect, highlight, compare, switch organs, enable/disable X-ray, jump MRI/CT slices, or walk through a surgical step, call the most appropriate tool so the 3D viewport updates automatically.',
    'Keep answers concise (2-5 clear sentences), accurate, and in plain medical-atlas prose (no markdown tables or code blocks).',
    'Ground your facts in the preloaded case library below:',
    catalog,
  ].join('\n\n');
}

function parseToolCall(name: string, rawArgs: string | undefined): UiAction | undefined {
  let args: Record<string, unknown> = {};
  try {
    args = JSON.parse(rawArgs || '{}');
  } catch {
    return undefined;
  }

  const validSlug = (v: unknown): CaseSlug | undefined =>
    v === 'brain' || v === 'heart' || v === 'knee' ? v : undefined;

  switch (name) {
    case 'highlight_mesh':
      if (typeof args.mesh_name !== 'string') return undefined;
      return {
        type: 'highlight_mesh',
        case_slug: validSlug(args.case_slug),
        mesh_name: args.mesh_name,
        slice_index: typeof args.slice_index === 'number' ? args.slice_index : undefined,
      };
    case 'jump_to_mri_slice':
      if (typeof args.slice_index !== 'number') return undefined;
      return { type: 'jump_to_mri_slice', slice_index: args.slice_index };
    case 'go_to_procedure_step':
      if (typeof args.step_order !== 'number') return undefined;
      return {
        type: 'go_to_procedure_step',
        case_slug: validSlug(args.case_slug),
        step_order: Math.max(1, Math.min(3, Math.round(args.step_order))),
      };
    case 'toggle_xray':
      if (typeof args.enabled !== 'boolean') return undefined;
      return { type: 'toggle_xray', enabled: args.enabled };
    case 'switch_case': {
      const slug = validSlug(args.case_slug);
      return slug ? { type: 'switch_case', case_slug: slug } : undefined;
    }
    default:
      return undefined;
  }
}

export async function POST(req: NextRequest) {
  let body: {
    message?: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    caseSlug?: CaseSlug;
    selectedMesh?: string | null;
    currentStep?: number;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const message = (body.message ?? '').trim();
  if (!message) {
    return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
  }

  const caseSlug: CaseSlug =
    body.caseSlug === 'heart' || body.caseSlug === 'knee' ? body.caseSlug : 'brain';
  const selectedMesh = body.selectedMesh ?? null;
  const currentStep = typeof body.currentStep === 'number' ? body.currentStep : 1;

  const groqApiKey = process.env.GROQ_API_KEY?.trim();
  const groqModel = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;

  // Clean local fallback when no Groq key is configured yet
  if (!groqApiKey) {
    const local = runLocalTutor(message, {
      activeCaseSlug: caseSlug,
      selectedMesh,
      currentStep,
    });
    return NextResponse.json({
      ...local,
      provider: 'local',
      model: 'local-fallback',
    });
  }

  const priorMessages = (body.history ?? []).slice(-6).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const groqMessages: Array<Record<string, unknown>> = [
    { role: 'system', content: buildSystemPrompt(caseSlug, selectedMesh, currentStep) },
    ...priorMessages,
    { role: 'user', content: message },
  ];

  try {
    const firstRes = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: `Bearer ${groqApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: groqModel,
        messages: groqMessages,
        tools: TOOLS,
        tool_choice: 'auto',
        reasoning_effort: 'medium',
        temperature: 0.3,
        max_completion_tokens: 700,
      }),
    });

    if (!firstRes.ok) {
      const errText = await firstRes.text();
      console.error('Groq API error:', firstRes.status, errText);
      const local = runLocalTutor(message, {
        activeCaseSlug: caseSlug,
        selectedMesh,
        currentStep,
      });
      return NextResponse.json({
        ...local,
        detail: `Groq API returned HTTP ${firstRes.status}; using local fallback. Check GROQ_API_KEY and model ID.`,
        provider: 'local',
        model: 'local-fallback',
      });
    }

    const firstData = await firstRes.json();
    const assistantMsg = firstData.choices?.[0]?.message;
    const toolCalls = Array.isArray(assistantMsg?.tool_calls) ? assistantMsg.tool_calls : [];

    let uiAction: UiAction | undefined;
    let reply: string = typeof assistantMsg?.content === 'string' ? assistantMsg.content.trim() : '';

    if (toolCalls.length > 0) {
      const tc = toolCalls[0];
      uiAction = parseToolCall(tc.function?.name, tc.function?.arguments);

      // If the model emitted only a tool call with empty text, run the follow-up turn for a crisp explanation
      if (!reply) {
        const followUpRes = await fetch(GROQ_ENDPOINT, {
          method: 'POST',
          signal: AbortSignal.timeout(10000),
          headers: {
            Authorization: `Bearer ${groqApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: groqModel,
            messages: [
              ...groqMessages,
              assistantMsg,
              {
                role: 'tool',
                tool_call_id: tc.id,
                content: JSON.stringify({ executed: true, uiAction: uiAction ?? null }),
              },
            ],
            reasoning_effort: 'low',
            temperature: 0.3,
            max_completion_tokens: 500,
          }),
        });

        if (followUpRes.ok) {
          const followData = await followUpRes.json();
          reply = followData.choices?.[0]?.message?.content?.trim() ?? '';
        }
      }
    }

    if (!reply) {
      reply = 'Updated the 3D viewport and synchronized imaging panel for the requested anatomical structure.';
    }

    return NextResponse.json({
      reply,
      actions: buildActionBadges(uiAction, caseSlug),
      uiAction,
      provider: 'groq',
      model: groqModel,
    });
  } catch (err) {
    console.error('Groq fetch failed:', err);
    const local = runLocalTutor(message, {
      activeCaseSlug: caseSlug,
      selectedMesh,
      currentStep,
    });
    return NextResponse.json({
      ...local,
      detail: 'Could not reach Groq API; using local fallback.',
      provider: 'local',
      model: 'local-fallback',
    });
  }
}

export async function GET() {
  const configured = Boolean(process.env.GROQ_API_KEY?.trim());
  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  return NextResponse.json({
    provider: configured ? 'groq' : 'local',
    model: configured ? model : 'local-fallback',
    configured,
  });
}
