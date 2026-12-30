import { ANATOMY_CASES } from './cases-data';
import { CaseSlug, ChatMessage, UiAction } from './types';

interface TutorContext {
  activeCaseSlug: CaseSlug;
  selectedMesh: string | null;
  currentStep: number;
}

export interface TutorResponse {
  reply: string;
  detail?: string;
  actions: NonNullable<ChatMessage['actions']>;
  uiAction?: UiAction;
}

/**
 * Context-aware local AI Tutor fallback mirroring the Supabase Edge Function
 * (`supabase/functions/anatomy-chat/index.ts`) tool-calling contract.
 * Returns structured `uiAction` commands that drive the 3D scene & MRI slice.
 */
export function runLocalTutor(query: string, ctx: TutorContext): TutorResponse {
  const q = query.toLowerCase();

  // Check for cross-case requests
  if (q.includes('lad') || q.includes('blockage') || q.includes('stent') || q.includes('angioplasty') || q.includes('heart') || q.includes('coronary')) {
    const heart = ANATOMY_CASES.heart;
    if (q.includes('procedure') || q.includes('step') || q.includes('angioplasty') || q.includes('stent')) {
      return {
        reply:
          'Angioplasty & Stenting proceeds in 3 phases: (1) Radial artery catheter access to the aortic root, (2) Guidewire crossing and balloon inflation across the 85% proximal LAD blockage, and (3) Drug-eluting stent deployment restoring TIMI-3 anterior wall perfusion.',
        detail: 'Use the Procedures tab or step controls to glide the 3D camera across each operative phase.',
        actions: [
          { label: 'Loaded Case: Heart', icon: 'case' },
          { label: 'Step 02: Balloon inflation', icon: 'step' },
          { label: 'CT Slice: 21 / 48', icon: 'slice' },
        ],
        uiAction: { type: 'go_to_procedure_step', case_slug: 'heart', step_order: 2 },
      };
    }
    return {
      reply:
        'Switched to the Cardiac case. The proximal Left Anterior Descending (LAD) artery shows an 85% focal atherosclerotic stenosis inside the anterior interventricular sulcus, threatening blood supply to the anterior left ventricular wall.',
      detail: 'Note: The labeled axial Cardiac CT Angiogram is synced to slice 21/48 to display LAD, LMCA, LV, RV, and RCA.',
      actions: [
        { label: 'Loaded Case: Heart', icon: 'case' },
        { label: 'Highlighted: LAD blockage', icon: 'focus', isPathology: true },
        { label: 'CT Slice: 21 / 48', icon: 'slice' },
      ],
      uiAction: { type: 'highlight_mesh', case_slug: 'heart', mesh_name: 'lad_blockage', slice_index: heart.parts.find(p => p.meshName === 'lad_blockage')!.linkedMriSlice },
    };
  }

  if (q.includes('acl') || q.includes('knee') || q.includes('meniscus') || q.includes('pcl') || q.includes('ligament') || q.includes('patella')) {
    const isMeniscus = q.includes('meniscus');
    const isPcl = q.includes('pcl');
    const isPatella = q.includes('patella');
    const mesh = isMeniscus
      ? (q.includes('lateral') ? 'lateral_meniscus' : 'medial_meniscus')
      : isPcl
        ? 'pcl'
        : isPatella
          ? 'patella'
          : 'acl_tear';
    const part = ANATOMY_CASES.knee.parts.find((p) => p.meshName === mesh)!;
    return {
      reply: `${part.displayName}: ${part.description} ${part.relatedPathology}`,
      detail: `Location: ${part.location} Function: ${part.clinicalFunction}`,
      actions: [
        { label: 'Loaded Case: Knee', icon: 'case' },
        { label: `Highlighted: ${part.displayName}`, icon: 'focus', isPathology: part.isPathology },
        { label: `MRI Slice: ${part.linkedMriSlice} / 28`, icon: 'slice' },
      ],
      uiAction: { type: 'highlight_mesh', case_slug: 'knee', mesh_name: mesh, slice_index: part.linkedMriSlice },
    };
  }

  if (q.includes('x-ray') || q.includes('xray') || q.includes('transparent') || q.includes('see inside') || q.includes('translucent')) {
    const turnOff = q.includes('off') || q.includes('disable') || q.includes('solid');
    return {
      reply: turnOff
        ? 'Disabled X-ray translucency and restored standard surface rendering so cortical contours and outer landmarks are clearly visible.'
        : 'Enabled X-ray translucent mode so outer anatomical walls become semi-transparent, allowing you to inspect the internal pathology core and deep landmarks clearly.',
      actions: [{ label: turnOff ? 'Surface Render' : 'X-Ray Enabled', icon: 'xray' }],
      uiAction: { type: 'toggle_xray', enabled: !turnOff },
    };
  }

  if (q.includes('procedure') || q.includes('surgery') || q.includes('step') || q.includes('craniotomy') || q.includes('resection')) {
    const active = ANATOMY_CASES[ctx.activeCaseSlug];
    const nextStep = Math.min(3, q.includes('1') || q.includes('first') ? 1 : q.includes('2') ? 2 : q.includes('3') ? 3 : ctx.currentStep);
    const step = active.procedureSteps.find((s) => s.stepOrder === nextStep) ?? active.procedureSteps[0];
    return {
      reply: `${active.procedureTitle} proceeds in 3 stages: ${active.procedureSteps.map((s) => `(${s.stepOrder}) ${s.title}`).join(', ')}. Focusing Step ${step.stepOrder}: ${step.summary}`,
      detail: `Safety landmark: ${step.safetyNote}`,
      actions: [
        { label: `Procedure Step 0${step.stepOrder}`, icon: 'step' },
        { label: `Focus: ${step.focusLabel}`, icon: 'focus' },
        { label: `Slice: ${step.linkedMriSlice} / ${active.totalSlices}`, icon: 'slice' },
      ],
      uiAction: { type: 'go_to_procedure_step', case_slug: active.slug, step_order: step.stepOrder },
    };
  }

  // Match any structure in the active case
  const activeCase = ANATOMY_CASES[ctx.activeCaseSlug];
  for (const part of activeCase.parts) {
    if (
      q.includes(part.displayName.toLowerCase()) ||
      q.includes(part.meshName.replace(/_/g, ' '))
    ) {
      return {
        reply: `${part.displayName}: ${part.description} ${part.clinicalFunction}`,
        detail: `Clinical note: ${part.relatedPathology}`,
        actions: [
          { label: `Highlighted: ${part.displayName}`, icon: 'focus', isPathology: part.isPathology },
          { label: `${activeCase.scanOrientation.split(' ')[0]} Slice: ${part.linkedMriSlice} / ${activeCase.totalSlices}`, icon: 'slice' },
        ],
        uiAction: { type: 'highlight_mesh', mesh_name: part.meshName, slice_index: part.linkedMriSlice },
      };
    }
  }

  // Default pathology / tumor question
  if (q.includes('tumor') || q.includes('tumour') || q.includes('where') || q.includes('affect') || q.includes('glioblastoma') || q.includes('pathology') || q.includes('edema')) {
    const pathPart = activeCase.parts.find((p) => p.isPathology) ?? activeCase.parts[0];
    return {
      reply: `The ${pathPart.displayName.toLowerCase()} is located in the ${pathPart.location} ${pathPart.clinicalFunction}`,
      detail: `${activeCase.radiologicalHallmarks[0]} ${activeCase.radiologicalHallmarks[1] ?? ''}`,
      actions: [
        { label: `Highlighted: ${pathPart.displayName}`, icon: 'focus', isPathology: true },
        { label: `Camera: ${activeCase.shortTitle} Focus`, icon: 'camera' },
        { label: `Slice: ${pathPart.linkedMriSlice} / ${activeCase.totalSlices}`, icon: 'slice' },
      ],
      uiAction: { type: 'highlight_mesh', mesh_name: pathPart.meshName, slice_index: pathPart.linkedMriSlice },
    };
  }

  // Generic helpful fallback synced to active structure
  const currentPart = activeCase.parts.find((p) => p.meshName === ctx.selectedMesh) ?? activeCase.parts.find((p) => p.isPathology) ?? activeCase.parts[0];
  return {
    reply: `Currently inspecting ${activeCase.shortTitle} — ${currentPart.displayName}. ${currentPart.description} Ask me about any specific structure (${activeCase.parts.map((p) => p.displayName).slice(0, 4).join(', ')}…), try "Enable X-ray mode", or ask to switch to the Heart or Knee case.`,
    detail: `Paired imaging: ${activeCase.scanModality} • ${activeCase.scanOrientation}.`,
    actions: [
      { label: `Active: ${currentPart.displayName}`, icon: 'focus', isPathology: currentPart.isPathology },
      { label: `Slice: ${currentPart.linkedMriSlice} / ${activeCase.totalSlices}`, icon: 'slice' },
    ],
  };
}
