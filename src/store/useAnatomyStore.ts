'use client';

import { create } from 'zustand';
import { ANATOMY_CASES } from '@/lib/cases-data';
import { CaseSlug, UiAction, Vec3 } from '@/lib/types';

interface AnatomyState {
  activeCaseSlug: CaseSlug;
  selectedMesh: string | null;
  hoveredMesh: string | null;
  mriSliceIndex: number;
  currentStep: number;
  xrayMode: boolean;
  isolateMode: boolean;
  labelsVisible: boolean;
  slicePlaneVisible: boolean;
  activeVariantId: string;
  cameraTarget: Vec3;
  cameraResetToken: number;

  // Actions matching solution.md
  loadCase: (slug: CaseSlug) => void;
  selectMesh: (meshName: string | null) => void;
  setHoveredMesh: (meshName: string | null) => void;
  setMriSlice: (index: number) => void;
  goToProcedureStep: (stepOrder: number) => void;
  toggleXRayMode: (enabled?: boolean) => void;
  toggleIsolateMode: (enabled?: boolean) => void;
  toggleLabelsVisible: (enabled?: boolean) => void;
  toggleSlicePlane: (enabled?: boolean) => void;
  setVariant: (variantId: string) => void;
  resetCamera: () => void;
  applyUiAction: (action: UiAction) => void;
}

const initialCase = ANATOMY_CASES.brain;
const initialPathology = initialCase.parts.find((p) => p.isPathology) ?? initialCase.parts[0];

export const useAnatomyStore = create<AnatomyState>((set, get) => ({
  activeCaseSlug: 'brain',
  selectedMesh: initialPathology.meshName,
  hoveredMesh: null,
  mriSliceIndex: initialPathology.linkedMriSlice,
  currentStep: 1,
  xrayMode: false,
  isolateMode: false,
  labelsVisible: true,
  slicePlaneVisible: true,
  activeVariantId: initialCase.variants[0].id,
  cameraTarget: initialPathology.cameraPosition,
  cameraResetToken: 0,

  loadCase: (slug) => {
    const nextCase = ANATOMY_CASES[slug];
    const defaultPart = nextCase.parts.find((p) => p.isPathology) ?? nextCase.parts[0];
    set({
      activeCaseSlug: slug,
      selectedMesh: defaultPart.meshName,
      hoveredMesh: null,
      mriSliceIndex: defaultPart.linkedMriSlice,
      currentStep: 1,
      activeVariantId: nextCase.variants[0].id,
      isolateMode: false,
      cameraTarget: nextCase.defaultCamera,
      cameraResetToken: get().cameraResetToken + 1,
    });
  },

  selectMesh: (meshName) => {
    const state = get();
    const currentCase = ANATOMY_CASES[state.activeCaseSlug];
    if (!meshName) {
      set({ selectedMesh: null });
      return;
    }
    const part = currentCase.parts.find((p) => p.meshName === meshName);
    if (!part) return;
    set({
      selectedMesh: meshName,
      mriSliceIndex: part.linkedMriSlice,
      cameraTarget: part.cameraPosition,
    });
  },

  setHoveredMesh: (meshName) => set({ hoveredMesh: meshName }),

  setMriSlice: (index) => {
    const currentCase = ANATOMY_CASES[get().activeCaseSlug];
    const clamped = Math.max(1, Math.min(currentCase.totalSlices, Math.round(index)));
    set({ mriSliceIndex: clamped });
  },

  goToProcedureStep: (stepOrder) => {
    const state = get();
    const currentCase = ANATOMY_CASES[state.activeCaseSlug];
    const step = currentCase.procedureSteps.find((s) => s.stepOrder === stepOrder) ?? currentCase.procedureSteps[0];
    set({
      currentStep: step.stepOrder,
      selectedMesh: step.focusMeshName,
      mriSliceIndex: step.linkedMriSlice,
      cameraTarget: step.cameraPosition,
    });
  },

  toggleXRayMode: (enabled) =>
    set((s) => ({ xrayMode: typeof enabled === 'boolean' ? enabled : !s.xrayMode })),

  toggleIsolateMode: (enabled) =>
    set((s) => ({ isolateMode: typeof enabled === 'boolean' ? enabled : !s.isolateMode })),

  toggleLabelsVisible: (enabled) =>
    set((s) => ({ labelsVisible: typeof enabled === 'boolean' ? enabled : !s.labelsVisible })),

  toggleSlicePlane: (enabled) =>
    set((s) => ({ slicePlaneVisible: typeof enabled === 'boolean' ? enabled : !s.slicePlaneVisible })),

  setVariant: (variantId) => set({ activeVariantId: variantId }),

  resetCamera: () => {
    const currentCase = ANATOMY_CASES[get().activeCaseSlug];
    set({
      cameraTarget: currentCase.defaultCamera,
      cameraResetToken: get().cameraResetToken + 1,
    });
  },

  applyUiAction: (action) => {
    const state = get();
    switch (action.type) {
      case 'switch_case': {
        state.loadCase(action.case_slug);
        break;
      }
      case 'highlight_mesh': {
        if (action.case_slug && action.case_slug !== state.activeCaseSlug) {
          state.loadCase(action.case_slug);
        }
        get().selectMesh(action.mesh_name);
        if (typeof action.slice_index === 'number') {
          get().setMriSlice(action.slice_index);
        }
        break;
      }
      case 'jump_to_mri_slice': {
        state.setMriSlice(action.slice_index);
        break;
      }
      case 'go_to_procedure_step': {
        if (action.case_slug && action.case_slug !== state.activeCaseSlug) {
          state.loadCase(action.case_slug);
        }
        get().goToProcedureStep(action.step_order);
        break;
      }
      case 'toggle_xray': {
        state.toggleXRayMode(action.enabled);
        break;
      }
    }
  },
}));
