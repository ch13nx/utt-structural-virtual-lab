import { describe, expect, it } from 'vitest';
import {
  BEAM_POINT_COUNT,
  MATERIAL_PRESETS,
  calculateSectionProperties,
  solveBeamBending,
  type BeamInput,
} from './structuralSolver';

function makeBaseInput(overrides: Partial<BeamInput> = {}): BeamInput {
  const mat = MATERIAL_PRESETS['steel-ct3'];
  return {
    supportType: 'simple',
    L: 4,
    section: { type: 'rect', b: 200, h: 300 },
    materialId: mat.id,
    E: mat.E,
    sigmaLimit: mat.sigmaLimit,
    isDuctile: mat.isDuctile,
    P: 100,
    a: 2,
    q: 0,
    ...overrides,
  };
}

describe('calculateSectionProperties', () => {
  it('computes rectangular section A, Ix, Wx, Wp accurately', () => {
    const props = calculateSectionProperties({ type: 'rect', b: 200, h: 300 });
    expect(props.A).toBe(60_000);
    expect(props.Ix).toBe(450_000_000);
    expect(props.Wx).toBe(3_000_000);
    expect(props.Wp).toBe(4_500_000);
    expect(props.shapeFactor).toBeCloseTo(1.5, 6);
  });

  it('computes I-beam section A, Ix, Wx, Wp accurately', () => {
    // I300: h=300, bf=150, tw=8, tf=12
    const props = calculateSectionProperties({
      type: 'i-beam',
      h: 300,
      bf: 150,
      tw: 8,
      tf: 12,
    });
    const hw = 300 - 24; // 276
    const expectedA = 2 * 150 * 12 + hw * 8; // 3600 + 2208 = 5808
    const expectedIx = (150 * 300 ** 3 - (150 - 8) * hw ** 3) / 12;
    expect(props.A).toBe(expectedA);
    expect(props.Ix).toBeCloseTo(expectedIx, 4);
    expect(props.Wx).toBeCloseTo(expectedIx / 150, 4);
    expect(props.shapeFactor).toBeGreaterThan(1.05);
    expect(props.shapeFactor).toBeLessThan(1.3);
  });
});

describe('solveBeamBending', () => {
  it('returns exactly 100 points along span L with required fields', () => {
    const res = solveBeamBending(makeBaseInput());
    expect(res.points).toHaveLength(BEAM_POINT_COUNT);
    expect(res.points[0].x).toBeCloseTo(0, 6);
    expect(res.points[BEAM_POINT_COUNT - 1].x).toBeCloseTo(4, 6);
    for (const pt of res.points) {
      expect(typeof pt.Q).toBe('number');
      expect(typeof pt.M).toBe('number');
      expect(typeof pt.y).toBe('number');
      expect(typeof pt.sigma).toBe('number');
      expect(['elastic', 'yielding', 'failure']).toContain(pt.status);
    }
  });

  it('solves simply supported beam under mid-span concentrated load P', () => {
    // L=4m, P=100kN at a=2m, E=210000 MPa, Ix=4.5e8 mm4 => EI = 94500 kN·m²
    const res = solveBeamBending(makeBaseInput({ supportType: 'simple', L: 4, P: 100, a: 2, q: 0 }));
    expect(res.reactions.RA).toBeCloseTo(50, 6);
    expect(res.reactions.RB).toBeCloseTo(50, 6);
    expect(res.extremes.maxAbsQ).toBeCloseTo(50, 6);
    expect(res.extremes.maxAbsM).toBeCloseTo(100, 6); // PL/4 = 100*4/4 = 100
    expect(res.extremes.maxSigma).toBeCloseTo(100 / 3, 4); // 33.333 MPa
    // f_max = PL^3 / (48 EI) = 100 * 64 / (48 * 94500) m = 1.410935 mm
    expect(res.extremes.maxDeflection).toBeCloseTo((100 * 64 * 1000) / (48 * 94_500), 4);
    expect(res.extremes.overallStatus).toBe('elastic');
  });

  it('solves simply supported beam under uniform load q', () => {
    const res = solveBeamBending(makeBaseInput({ supportType: 'simple', L: 6, P: 0, q: 20 }));
    // RA = RB = qL/2 = 60 kN; M_max = qL^2/8 = 20*36/8 = 90 kN·m
    expect(res.reactions.RA).toBeCloseTo(60, 6);
    expect(res.reactions.RB).toBeCloseTo(60, 6);
    expect(res.extremes.maxAbsQ).toBeCloseTo(60, 6);
    expect(res.extremes.maxAbsM).toBeCloseTo(90, 6);
    // f_max = 5 q L^4 / (384 EI)
    const EI = 210_000 * 450_000_000 * 1e-9;
    const expectedF = ((5 * 20 * 6 ** 4) / (384 * EI)) * 1000;
    expect(res.extremes.maxDeflection).toBeCloseTo(expectedF, 3);
  });

  it('solves cantilever beam under tip load P and uniform load q', () => {
    const res = solveBeamBending(makeBaseInput({ supportType: 'cantilever', L: 3, P: 40, a: 3, q: 10 }));
    // RA = 40 + 10*3 = 70 kN; MA = -(40*3 + 10*9/2) = -165 kN·m
    expect(res.reactions.RA).toBeCloseTo(70, 6);
    expect(res.reactions.MA).toBeCloseTo(-165, 6);
    expect(res.extremes.maxAbsM).toBeCloseTo(165, 6);
    const EI = 210_000 * 450_000_000 * 1e-9;
    const expectedF = ((40 * 27) / (3 * EI) + (10 * 81) / (8 * EI)) * 1000;
    expect(res.extremes.maxDeflection).toBeCloseTo(expectedF, 3);
    expect(res.points[BEAM_POINT_COUNT - 1].M).toBeCloseTo(0, 5);
  });

  it('solves fixed-fixed beam under off-center point load P and uniform load q', () => {
    const L = 6;
    const a = 2; // b = 4
    const P = 90;
    const q = 12;
    const res = solveBeamBending(makeBaseInput({ supportType: 'fixed-fixed', L, P, a, q }));

    // MA = -(P*a*b^2/L^2 + q*L^2/12) = -(90*2*16/36 + 12*36/12) = -(80 + 36) = -116 kN·m
    // MB = -(P*a^2*b/L^2 + q*L^2/12) = -(90*4*4/36 + 36) = -(40 + 36) = -76 kN·m
    expect(res.reactions.MA).toBeCloseTo(-116, 5);
    expect(res.reactions.MB).toBeCloseTo(-76, 5);
    expect(res.reactions.RA + res.reactions.RB).toBeCloseTo(P + q * L, 5);
    expect(res.points[0].y).toBeCloseTo(0, 6);
    expect(res.points[BEAM_POINT_COUNT - 1].y).toBeCloseTo(0, 6);
    expect(res.points[BEAM_POINT_COUNT - 1].M).toBeCloseTo(-76, 4);
  });

  it('detects yielding and failure states for ductile vs brittle materials', () => {
    // Ductile steel CT3: sigma_y = 240 MPa, rect Wx = 3e6 mm³ => M_y = 720 kN·m
    // Simple beam L=4m, P at midspan => M = P*L/4 = P => Py = 720 kN, Pu = 1.5*720 = 1080 kN
    const elastic = solveBeamBending(makeBaseInput({ P: 500 }));
    expect(elastic.extremes.overallStatus).toBe('elastic');
    expect(elastic.extremes.Py).toBeCloseTo(720, 1);
    expect(elastic.extremes.Pu).toBeCloseTo(1080, 1);

    const yielding = solveBeamBending(makeBaseInput({ P: 800 }));
    expect(yielding.extremes.overallStatus).toBe('yielding');

    const failure = solveBeamBending(makeBaseInput({ P: 1100 }));
    expect(failure.extremes.overallStatus).toBe('failure');

    // Brittle concrete B25: Rb = 14.5 MPa => M_u = 14.5 * 3 = 43.5 kN·m => Pu = Py = 43.5 kN
    const conc = MATERIAL_PRESETS['concrete-b25'];
    const concreteFail = solveBeamBending(
      makeBaseInput({
        materialId: conc.id,
        E: conc.E,
        sigmaLimit: conc.sigmaLimit,
        isDuctile: conc.isDuctile,
        P: 50,
      })
    );
    expect(concreteFail.extremes.Py).toBeCloseTo(43.5, 1);
    expect(concreteFail.extremes.Pu).toBeCloseTo(43.5, 1);
    expect(concreteFail.extremes.overallStatus).toBe('failure');
  });
});
