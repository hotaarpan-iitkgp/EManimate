/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum MachineBranch {
  DC_MACHINE = "dc",
  AC_INDUCTION = "ac",
  SYNCHRONOUS = "sync",
}

export enum EvolutionStep {
  SINGLE_WIRE = 1,
  SINGLE_LOOP = 2,
  // DC Machine Branch Steps
  SPLIT_RING = 3,
  MULTI_COIL = 4,
  // AC Induction Branch Steps (Phases as steps)
  INDUCTION_PHASE_1 = 5,
  INDUCTION_PHASE_2 = 6,
  INDUCTION_PHASE_3 = 7,
  INDUCTION_PHASE_4 = 8,
  // Synchronous Motor Branch Steps
  SYNC_PHASE_1 = 9,
  SYNC_PHASE_2 = 10,
  SYNC_PHASE_3 = 11,
  SYNC_PHASE_4 = 12,
}

export interface VectorSettings {
  showBField: boolean;
  showCurrent: boolean;
  showForce: boolean;
  showLenzLoops: boolean;
  showSyncFieldLines: boolean;
  showResultantRmf: boolean;
}

export interface MotorState {
  currentStep: EvolutionStep;
  theta: number; // in degrees, 0 to 360
  isPlaying: boolean;
  fieldStrengthB: number; // 0 to 2 Tesla
  currentMagnitudeI: number; // -5 to +5 Amperes
  animationSpeed: number; // multiplier for speed
  vectors: VectorSettings;
  stalled: boolean;
}

export interface StepDescription {
  id: EvolutionStep;
  title: string;
  subtitle: string;
  physicsLaws: string[];
  description: string;
  limitations: string;
  engineeringFix: string;
  formula: string;
  latexFormula: string;
}
