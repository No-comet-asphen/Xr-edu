export type CaseSlug = 'brain' | 'heart' | 'knee';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface AnatomyPart {
  meshName: string;
  displayName: string;
  isPathology: boolean;
  description: string;
  location: string;
  clinicalFunction: string;
  relatedPathology: string;
  linkedMriSlice: number;
  /** Normalized pin position in centered 3D organ space (organ fits inside ~2.2 unit radius box) */
  pinPosition: Vec3;
  /** Optional volumetric radius for translucent pathology overlay */
  pathologyRadius?: number;
  /** Target camera offset when focused */
  cameraPosition: Vec3;
}

export interface ProcedureStep {
  stepOrder: number;
  title: string;
  summary: string;
  focusMeshName: string;
  focusLabel: string;
  safetyNote: string;
  trajectory: string;
  linkedMriSlice: number;
  cameraPosition: Vec3;
}

export interface ScanSlice {
  index: number;
  label: string;
  plane: string;
  imageUrl: string;
  note: string;
  isRealPatientAsset?: boolean;
  /** Optional normalized Y/X position for the 3D reference slice plane (-0.9..0.9) */
  planeOffset: number;
}

export interface ModelVariant {
  id: string;
  label: string;
  description: string;
  /** GLB files loaded together in aligned coordinates */
  files: {
    url: string;
    role: 'primary' | 'outer' | 'inner';
    color: string;
    opacity?: number;
    roughness?: number;
    metalness?: number;
  }[];
  /** Rotation applied to normalize Z-up / medical scan axes to Y-up upright view */
  rotation: [number, number, number];
}

export interface AnatomyCase {
  slug: CaseSlug;
  code: string;
  title: string;
  shortTitle: string;
  category: 'NEUROLOGY' | 'CARDIOLOGY' | 'ORTHOPEDICS';
  systemLabel: string;
  difficulty: 'Foundational' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  diseaseName: string;
  diseaseBadge: string;
  diseaseSummary: string;
  radiologicalHallmarks: string[];
  cardImage: string;
  procedureTitle: string;
  procedureSubtitle: string;
  procedureImage: string;
  scanModality: string;
  scanOrientation: string;
  scanThickness: string;
  scanWindowLevel: string;
  scanAxis: 'y' | 'x' | 'z';
  totalSlices: number;
  scanNote?: string;
  defaultCamera: Vec3;
  variants: ModelVariant[];
  parts: AnatomyPart[];
  procedureSteps: ProcedureStep[];
  scans: ScanSlice[];
  progressPct: number;
  completedStructures: number;
}

export type UiAction =
  | { type: 'highlight_mesh'; case_slug?: CaseSlug; mesh_name: string; slice_index?: number }
  | { type: 'jump_to_mri_slice'; slice_index: number }
  | { type: 'go_to_procedure_step'; case_slug?: CaseSlug; step_order: number }
  | { type: 'toggle_xray'; enabled: boolean }
  | { type: 'switch_case'; case_slug: CaseSlug };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  detail?: string;
  actions?: { label: string; icon: 'focus' | 'camera' | 'slice' | 'case' | 'xray' | 'step'; isPathology?: boolean }[];
  uiAction?: UiAction;
}
