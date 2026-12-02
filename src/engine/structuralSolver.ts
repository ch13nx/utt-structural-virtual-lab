/**
 * Module tính toán giải tích cho bài toán Dầm chịu uốn ngang phẳng
 * UTT Structural Virtual Lab (UTT-VSL)
 *
 * Quy ước hệ đơn vị đầu vào/ra chuẩn kỹ thuật:
 * - Chiều dài nhịp L, vị trí đặt lực a, tọa độ x: mét (m)
 * - Kích thước tiết diện b, h, bf, tw, tf: milimét (mm)
 * - Mô-đun đàn hồi E, ứng suất giới hạn σ_y / R_b, ứng suất pháp σ: MPa (N/mm²)
 * - Lực tập trung P, lực cắt Q, phản lực R_A, R_B: kN
 * - Tải phân bố đều q: kN/m
 * - Mô-men uốn M, mô-men ngàm M_A, M_B: kN·m
 * - Độ võng y(x), chuyển vị Δ: milimét (mm), chiều dương hướng xuống
 */

export type SupportType = 'simple' | 'cantilever' | 'fixed-fixed';
export type SectionType = 'rect' | 'i-beam';
export type MaterialId = 'steel-ct3' | 'concrete-b25' | 'aluminum' | 'custom';
export type WorkingStatus = 'elastic' | 'yielding' | 'failure';

export interface MaterialPreset {
  id: MaterialId;
  name: string;
  E: number; // MPa
  sigmaLimit: number; // MPa (σ_y hoặc R_b)
  limitSymbol: string;
  isDuctile: boolean;
  description: string;
}

export const MATERIAL_PRESETS: Record<MaterialId, MaterialPreset> = {
  'steel-ct3': {
    id: 'steel-ct3',
    name: 'Thép CT3',
    E: 210_000,
    sigmaLimit: 240,
    limitSymbol: 'σ_y',
    isDuctile: true,
    description: 'Thép các-bon kết cấu thông dụng (E = 2,1×10⁵ MPa, σ_y = 240 MPa)',
  },
  'concrete-b25': {
    id: 'concrete-b25',
    name: 'Bê tông B25',
    E: 30_000,
    sigmaLimit: 14.5,
    limitSymbol: 'R_b',
    isDuctile: false,
    description: 'Bê tông cấp độ bền B25 (E = 3,0×10⁴ MPa, R_b = 14,5 MPa)',
  },
  aluminum: {
    id: 'aluminum',
    name: 'Hợp kim nhôm',
    E: 70_000,
    sigmaLimit: 150,
    limitSymbol: 'σ_y',
    isDuctile: true,
    description: 'Hợp kim nhôm kết cấu nhẹ (E = 7,0×10⁴ MPa, σ_y = 150 MPa)',
  },
  custom: {
    id: 'custom',
    name: 'Tùy chỉnh',
    E: 100_000,
    sigmaLimit: 200,
    limitSymbol: 'σ_gh',
    isDuctile: true,
    description: 'Thông số cơ lý do người dùng tự khai báo',
  },
};

export interface RectSectionParams {
  type: 'rect';
  b: number; // mm
  h: number; // mm
}

export interface IBeamSectionParams {
  type: 'i-beam';
  h: number; // mm - chiều cao toàn tiết diện
  bf: number; // mm - bề rộng bản cánh
  tw: number; // mm - bề dày bản bụng
  tf: number; // mm - bề dày bản cánh
}

export type SectionParams = RectSectionParams | IBeamSectionParams;

export interface SectionProperties {
  A: number; // mm²
  Ix: number; // mm⁴
  Wx: number; // mm³
  Wp: number; // mm³ - mô-men chống uốn dẻo
  shapeFactor: number; // k_p = Wp / Wx
}

export interface BeamInput {
  supportType: SupportType;
  L: number; // m
  section: SectionParams;
  materialId: MaterialId;
  E: number; // MPa
  sigmaLimit: number; // MPa
  isDuctile: boolean;
  P: number; // kN (hướng xuống >= 0)
  a: number; // m (0 <= a <= L)
  q: number; // kN/m (hướng xuống >= 0)
}

export interface BeamReactions {
  RA: number; // kN (hướng lên dương)
  RB: number; // kN (hướng lên dương)
  MA: number; // kN·m (căng thớ dưới dương theo quy ước nội lực)
  MB: number; // kN·m
}

export interface BeamPointResult {
  x: number; // m
  Q: number; // kN
  M: number; // kN·m
  y: number; // mm (chuyển vị đứng hướng xuống dương)
  sigma: number; // MPa
  safetyFactor: number | null; // null nếu sigma === 0 (tương ứng vô cùng)
  status: WorkingStatus;
}

export interface LoadDeflectionPoint {
  P: number; // kN
  delta: number; // mm
  status: WorkingStatus;
}

export interface BeamExtremes {
  maxAbsQ: number; // kN
  xAtMaxQ: number; // m
  maxAbsM: number; // kN·m
  xAtMaxM: number; // m
  maxPositiveM: number; // kN·m
  maxNegativeM: number; // kN·m
  maxDeflection: number; // mm
  xAtMaxDeflection: number; // m
  maxSigma: number; // MPa
  xAtMaxSigma: number; // m
  minSafetyFactor: number | null;
  overallStatus: WorkingStatus;
  Py: number; // kN - tải trọng P bắt đầu chảy dẻo / đạt giới hạn đàn hồi
  Pu: number; // kN - tải trọng P phá hủy (khớp dẻo hoặc phá hủy giòn)
}

export interface BeamAnalysisResult {
  sectionProps: SectionProperties;
  reactions: BeamReactions;
  points: BeamPointResult[];
  extremes: BeamExtremes;
  loadDeflectionCurve: LoadDeflectionPoint[];
}

export const BEAM_POINT_COUNT = 100;

/**
 * Tính các đặc trưng hình học của mặt cắt ngang:
 * Diện tích A (mm²), Mô-men quán tính Ix (mm⁴), Mô-men chống uốn Wx (mm³),
 * Mô-men chống uốn dẻo Wp (mm³) và hệ số hình dạng dẻo Wp / Wx.
 */
export function calculateSectionProperties(section: SectionParams): SectionProperties {
  if (section.type === 'rect') {
    const b = Math.max(1, section.b);
    const h = Math.max(1, section.h);
    const A = b * h;
    const Ix = (b * h ** 3) / 12;
    const Wx = (b * h ** 2) / 6;
    const Wp = (b * h ** 2) / 4;
    return {
      A,
      Ix,
      Wx,
      Wp,
      shapeFactor: Wp / Wx, // 1.5
    };
  }

  const h = Math.max(10, section.h);
  const bf = Math.max(10, section.bf);
  const tf = Math.min(Math.max(1, section.tf), h / 2 - 1);
  const tw = Math.min(Math.max(1, section.tw), bf - 1);
  const hw = h - 2 * tf;

  const A = 2 * bf * tf + hw * tw;
  const Ix = (bf * h ** 3 - (bf - tw) * hw ** 3) / 12;
  const Wx = Ix / (h / 2);
  const Wp = bf * tf * (h - tf) + (tw * hw ** 2) / 4;

  return {
    A,
    Ix,
    Wx,
    Wp,
    shapeFactor: Wx > 0 ? Wp / Wx : 1.15,
  };
}

function clampLoadPosition(a: number, L: number): number {
  return Math.min(Math.max(0, a), L);
}

function macaulay(x: number, a: number, power = 1): number {
  const diff = x - a;
  if (diff <= 0) return 0;
  return power === 1 ? diff : diff ** power;
}

/**
 * Giải phản lực gối tựa theo sơ đồ liên kết
 */
export function calculateReactions(
  supportType: SupportType,
  L: number,
  P: number,
  a: number,
  q: number
): BeamReactions {
  const posA = clampLoadPosition(a, L);
  const b = L - posA;

  if (supportType === 'simple') {
    const RA = (P * b) / L + (q * L) / 2;
    const RB = (P * posA) / L + (q * L) / 2;
    return { RA, RB, MA: 0, MB: 0 };
  }

  if (supportType === 'cantilever') {
    const RA = P + q * L;
    const MA = -(P * posA + (q * L * L) / 2);
    return { RA, RB: 0, MA, MB: 0 };
  }

  // Dầm hai đầu ngàm (fixed-fixed)
  const MA_P = -(P * posA * b * b) / (L * L);
  const MB_P = -(P * posA * posA * b) / (L * L);
  const RA_P = (P * b * b * (L + 2 * posA)) / L ** 3;
  const RB_P = (P * posA * posA * (3 * L - 2 * posA)) / L ** 3;

  const MA_q = -(q * L * L) / 12;
  const MB_q = -(q * L * L) / 12;
  const RA_q = (q * L) / 2;
  const RB_q = (q * L) / 2;

  return {
    RA: RA_P + RA_q,
    RB: RB_P + RB_q,
    MA: MA_P + MA_q,
    MB: MB_P + MB_q,
  };
}

interface InternalBeamEvaluator {
  reactions: BeamReactions;
  evalQ: (x: number, side?: 'left' | 'right') => number;
  evalM: (x: number) => number;
  evalYmm: (x: number) => number;
}

function createBeamEvaluator(
  supportType: SupportType,
  L: number,
  P: number,
  a: number,
  q: number,
  E: number,
  Ix: number
): InternalBeamEvaluator {
  const posA = clampLoadPosition(a, L);
  const b = L - posA;
  const reactions = calculateReactions(supportType, L, P, posA, q);

  // Độ cứng chống uốn EI quy đổi sang kN·m²:
  // E [MPa = 10³ kN/m²] * Ix [mm⁴ = 10⁻¹² m⁴] = E * Ix * 10⁻⁹ [kN·m²]
  const EI_kNm2 = Math.max(1e-12, E * Ix * 1e-9);

  const evalQ = (x: number, side: 'left' | 'right' = 'right'): number => {
    const clampedX = Math.min(Math.max(0, x), L);
    let passedP = false;
    if (P !== 0) {
      if (side === 'left') {
        passedP = clampedX > posA;
      } else {
        passedP = clampedX >= posA && posA < L;
      }
    }
    const baseQ = reactions.RA - q * clampedX - (passedP ? P : 0);
    // Tại đầu tự do của công-xôn (x = L) khi tải đặt tại mép L, lực cắt mặt cắt phải = 0
    if (supportType === 'cantilever' && clampedX >= L && side === 'right') {
      return 0;
    }
    return baseQ;
  };

  const evalM = (x: number): number => {
    const clampedX = Math.min(Math.max(0, x), L);
    return (
      reactions.MA +
      reactions.RA * clampedX -
      0.5 * q * clampedX * clampedX -
      P * macaulay(clampedX, posA, 1)
    );
  };

  const evalYmm = (x: number): number => {
    const cx = Math.min(Math.max(0, x), L);
    let yMeter = 0;

    if (supportType === 'simple') {
      const yq = (q * cx * (L ** 3 - 2 * L * cx ** 2 + cx ** 3)) / (24 * EI_kNm2);
      let yp = 0;
      if (cx <= posA) {
        yp = (P * b * cx * (L ** 2 - b ** 2 - cx ** 2)) / (6 * L * EI_kNm2);
      } else {
        yp = (P * posA * (L - cx) * (2 * L * cx - cx ** 2 - posA ** 2)) / (6 * L * EI_kNm2);
      }
      yMeter = yq + yp;
    } else if (supportType === 'cantilever') {
      const yq = (q * cx ** 2 * (6 * L ** 2 - 4 * L * cx + cx ** 2)) / (24 * EI_kNm2);
      let yp = 0;
      if (cx <= posA) {
        yp = (P * cx ** 2 * (3 * posA - cx)) / (6 * EI_kNm2);
      } else {
        yp = (P * posA ** 2 * (3 * cx - posA)) / (6 * EI_kNm2);
      }
      yMeter = yq + yp;
    } else {
      // Hai đầu ngàm: tích phân phương trình vi phân đường đàn hồi
      const yq = (q * cx ** 2 * (L - cx) ** 2) / (24 * EI_kNm2);
      const yp =
        ((P * b ** 2 * cx ** 2) / (6 * L ** 3 * EI_kNm2)) *
          (3 * posA * L - (L + 2 * posA) * cx) +
        (P * macaulay(cx, posA, 3)) / (6 * EI_kNm2);
      yMeter = yq + yp;
    }

    return yMeter * 1000;
  };

  return { reactions, evalQ, evalM, evalYmm };
}

function classifyStatus(
  sigma: number,
  sigmaLimit: number,
  isDuctile: boolean,
  shapeFactor: number
): WorkingStatus {
  if (sigmaLimit <= 0) return 'failure';
  const eps = 1e-6;
  if (isDuctile) {
    const sigmaPlastic = sigmaLimit * shapeFactor;
    if (sigma + eps >= sigmaPlastic) return 'failure';
    if (sigma + eps >= sigmaLimit) return 'yielding';
    return 'elastic';
  }
  // Vật liệu giòn (như bê tông không cốt thép): vượt R_b là phá hủy giòn
  if (sigma + eps >= sigmaLimit) return 'failure';
  return 'elastic';
}

function computeStressMPa(momentKNm: number, WxMm3: number): number {
  if (WxMm3 <= 0) return 0;
  // M [kN·m] = M * 10⁶ [N·mm] => σ = (|M| * 10⁶) / Wx [MPa]
  return (Math.abs(momentKNm) * 1e6) / WxMm3;
}

function computeExtremes(
  input: BeamInput,
  sectionProps: SectionProperties,
  evalObj: InternalBeamEvaluator
): Omit<BeamExtremes, 'Py' | 'Pu'> {
  const { L, P, a, q, sigmaLimit, isDuctile } = input;
  const posA = clampLoadPosition(a, L);

  // Tập hợp các tọa độ ứng viên cho cực trị giải tích
  const candidates = new Set<number>([0, posA, L]);
  if (q > 1e-9) {
    const xZeroLeft = evalObj.reactions.RA / q;
    if (xZeroLeft > 0 && xZeroLeft < posA) candidates.add(xZeroLeft);
    const xZeroRight = (evalObj.reactions.RA - P) / q;
    if (xZeroRight > posA && xZeroRight < L) candidates.add(xZeroRight);
  }
  // Bổ sung lưới mịn để bắt chính xác vị trí cực trị độ võng
  const fineSteps = 200;
  for (let i = 0; i <= fineSteps; i++) {
    candidates.add((L * i) / fineSteps);
  }

  let maxAbsQ = 0;
  let xAtMaxQ = 0;
  let maxAbsM = 0;
  let xAtMaxM = 0;
  let maxPositiveM = 0;
  let maxNegativeM = 0;
  let maxDeflection = 0;
  let xAtMaxDeflection = 0;

  for (const x of candidates) {
    const qLeft = evalObj.evalQ(x, 'left');
    const qRight = evalObj.evalQ(x, 'right');
    const absQ = Math.max(Math.abs(qLeft), Math.abs(qRight));
    if (absQ > maxAbsQ) {
      maxAbsQ = absQ;
      xAtMaxQ = x;
    }

    const m = evalObj.evalM(x);
    if (m > maxPositiveM) maxPositiveM = m;
    if (m < maxNegativeM) maxNegativeM = m;
    if (Math.abs(m) > maxAbsM) {
      maxAbsM = Math.abs(m);
      xAtMaxM = x;
    }

    const y = evalObj.evalYmm(x);
    if (Math.abs(y) > maxDeflection) {
      maxDeflection = Math.abs(y);
      xAtMaxDeflection = x;
    }
  }

  const maxSigma = computeStressMPa(maxAbsM, sectionProps.Wx);
  const xAtMaxSigma = xAtMaxM;
  const minSafetyFactor = maxSigma > 1e-9 ? sigmaLimit / maxSigma : null;
  const overallStatus = classifyStatus(maxSigma, sigmaLimit, isDuctile, sectionProps.shapeFactor);

  return {
    maxAbsQ,
    xAtMaxQ,
    maxAbsM,
    xAtMaxM,
    maxPositiveM,
    maxNegativeM,
    maxDeflection,
    xAtMaxDeflection,
    maxSigma,
    xAtMaxSigma,
    minSafetyFactor,
    overallStatus,
  };
}

function findCriticalLoadP(
  input: BeamInput,
  sectionProps: SectionProperties,
  targetStressMPa: number
): number {
  const maxSigmaAtP = (testP: number): number => {
    const ev = createBeamEvaluator(
      input.supportType,
      input.L,
      testP,
      input.a,
      input.q,
      input.E,
      sectionProps.Ix
    );
    return computeExtremes({ ...input, P: testP }, sectionProps, ev).maxSigma;
  };

  if (targetStressMPa <= 0 || maxSigmaAtP(0) >= targetStressMPa) {
    return 0;
  }

  // Trường hợp tải P đặt ngay tại ngàm (a=0 hoặc a=L với dầm hai đầu ngàm / gối tựa) không gây mô-men uốn
  const slopeCheck = maxSigmaAtP(100) - maxSigmaAtP(0);
  if (slopeCheck <= 1e-9) {
    return Infinity;
  }

  let lo = 0;
  let hi = 100;
  while (maxSigmaAtP(hi) < targetStressMPa && hi < 1e9) {
    hi *= 2;
  }
  if (maxSigmaAtP(hi) < targetStressMPa) {
    return Infinity;
  }

  for (let i = 0; i < 48; i++) {
    const mid = 0.5 * (lo + hi);
    if (maxSigmaAtP(mid) < targetStressMPa) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return 0.5 * (lo + hi);
}

/**
 * Tính toán toàn bộ bài toán dầm chịu uốn ngang phẳng:
 * - Đặc trưng hình học tiết diện
 * - Phản lực gối tựa
 * - Mảng 100 điểm dọc nhịp L: x, Q(x), M(x), y(x), σ(x), hệ số an toàn và trạng thái
 * - Giá trị cực trị & tải trọng giới hạn Py, Pu
 * - Đường cong quan hệ Tải trọng – Chuyển vị (P – Δ)
 */
export function solveBeamBending(rawInput: BeamInput): BeamAnalysisResult {
  const L = Math.max(0.5, rawInput.L);
  const input: BeamInput = {
    ...rawInput,
    L,
    a: clampLoadPosition(rawInput.a, L),
    P: Math.max(0, rawInput.P),
    q: Math.max(0, rawInput.q),
    E: Math.max(100, rawInput.E),
    sigmaLimit: Math.max(0.1, rawInput.sigmaLimit),
  };

  const sectionProps = calculateSectionProperties(input.section);
  const evaluator = createBeamEvaluator(
    input.supportType,
    input.L,
    input.P,
    input.a,
    input.q,
    input.E,
    sectionProps.Ix
  );

  const points: BeamPointResult[] = [];
  for (let i = 0; i < BEAM_POINT_COUNT; i++) {
    const x = (input.L * i) / (BEAM_POINT_COUNT - 1);
    // Chọn phía lấy giá trị lực cắt để thể hiện rõ bước nhảy tại x = a
    const side: 'left' | 'right' = x >= input.a ? 'right' : 'left';
    const Q = evaluator.evalQ(x, side);
    const M = evaluator.evalM(x);
    const y = evaluator.evalYmm(x);
    const sigma = computeStressMPa(M, sectionProps.Wx);
    const safetyFactor = sigma > 1e-9 ? input.sigmaLimit / sigma : null;
    const status = classifyStatus(
      sigma,
      input.sigmaLimit,
      input.isDuctile,
      sectionProps.shapeFactor
    );

    points.push({ x, Q, M, y, sigma, safetyFactor, status });
  }

  const baseExtremes = computeExtremes(input, sectionProps, evaluator);

  const Py = findCriticalLoadP(input, sectionProps, input.sigmaLimit);
  const Pu = input.isDuctile
    ? findCriticalLoadP(input, sectionProps, input.sigmaLimit * sectionProps.shapeFactor)
    : Py;

  // Xây dựng đường cong quan hệ Tải trọng – Chuyển vị (P - Δ)
  const finitePu = Number.isFinite(Pu) && Pu > 0 ? Pu : Math.max(input.P * 1.5, 100);
  const maxChartP = Math.max(input.P * 1.15, finitePu * 1.15, 20);
  const curveSteps = 45;
  const loadDeflectionCurve: LoadDeflectionPoint[] = [];

  const evalMaxDeflectionAtP = (pVal: number): { delta: number; status: WorkingStatus } => {
    const ev = createBeamEvaluator(
      input.supportType,
      input.L,
      pVal,
      input.a,
      input.q,
      input.E,
      sectionProps.Ix
    );
    const ext = computeExtremes({ ...input, P: pVal }, sectionProps, ev);
    let delta = ext.maxDeflection;

    // Mô phỏng suy giảm độ cứng sau giới hạn chảy dẻo đối với vật liệu dẻo
    if (input.isDuctile && Number.isFinite(Py) && pVal > Py) {
      const evY = createBeamEvaluator(
        input.supportType,
        input.L,
        Py,
        input.a,
        input.q,
        input.E,
        sectionProps.Ix
      );
      const deltaY = computeExtremes({ ...input, P: Py }, sectionProps, evY).maxDeflection;
      const plasticSpan = Math.max(1e-3, finitePu - Py);
      const ratio = Math.min(1.5, (pVal - Py) / plasticSpan);
      // Độ cứng tiếp tuyến giảm dần khi phát triển vùng dẻo
      delta = deltaY + (delta - deltaY) * (1 + 4.5 * ratio * ratio);
    }

    return { delta, status: ext.overallStatus };
  };

  // Đảm bảo điểm Py và Pu và P hiện tại xuất hiện chính xác trên đường cong
  const pValues = new Set<number>();
  for (let i = 0; i <= curveSteps; i++) {
    pValues.add((maxChartP * i) / curveSteps);
  }
  if (Number.isFinite(Py) && Py >= 0 && Py <= maxChartP) pValues.add(Py);
  if (Number.isFinite(Pu) && Pu >= 0 && Pu <= maxChartP) pValues.add(Pu);
  if (input.P >= 0 && input.P <= maxChartP) pValues.add(input.P);

  const sortedPs = Array.from(pValues).sort((p1, p2) => p1 - p2);
  for (const pVal of sortedPs) {
    // Đối với vật liệu giòn (Bê tông B25), đường cong P-Δ dừng tại ngưỡng phá hủy giòn Pu
    if (!input.isDuctile && Number.isFinite(Pu) && pVal > Pu * 1.001 && pVal > input.P) {
      continue;
    }
    const { delta, status } = evalMaxDeflectionAtP(pVal);
    loadDeflectionCurve.push({ P: pVal, delta, status });
  }

  // Cập nhật maxDeflection thực tế nếu vật liệu dẻo đã vượt ngưỡng chảy Py
  let effectiveMaxDeflection = baseExtremes.maxDeflection;
  if (input.isDuctile && Number.isFinite(Py) && input.P > Py) {
    effectiveMaxDeflection = evalMaxDeflectionAtP(input.P).delta;
  }

  return {
    sectionProps,
    reactions: evaluator.reactions,
    points,
    extremes: {
      ...baseExtremes,
      maxDeflection: effectiveMaxDeflection,
      Py,
      Pu,
    },
    loadDeflectionCurve,
  };
}
