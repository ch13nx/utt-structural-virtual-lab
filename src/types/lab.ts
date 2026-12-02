import type { BeamAnalysisResult, BeamInput } from '../engine/structuralSolver';

export interface SavedScenario {
  id: string;
  name: string;
  color: string;
  input: BeamInput;
  result: BeamAnalysisResult;
}

export const SCENARIO_COLORS = ['#2563eb', '#9333ea', '#ea580c', '#db2777'] as const;
export const MAX_SAVED_SCENARIOS = 4;
