import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  BeamAnalysisResult,
  BeamInput,
  BeamPointResult,
  LoadDeflectionPoint,
} from '../engine/structuralSolver';
import type { SavedScenario } from '../types/lab';
import { formatNum, formatSafetyFactor, getStatusMeta } from '../utils/formatters';
import { InfoTooltip } from './InfoTooltip';

interface AnalysisChartsProps {
  input: BeamInput;
  result: BeamAnalysisResult;
  recordedCurve: LoadDeflectionPoint[] | null;
  isAutoLoading: boolean;
  savedScenarios: SavedScenario[];
}

interface PointTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: BeamPointResult }>;
  isDuctile: boolean;
}

function BeamPointTooltip({ active, payload, isDuctile }: PointTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const meta = getStatusMeta(pt.status, isDuctile);

  return (
    <div className="rounded-lg border border-slate-200 bg-white/95 p-2.5 text-xs shadow-md backdrop-blur-xs">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-slate-100 pb-1">
        <span className="font-semibold text-slate-900 tabular-nums">
          Tọa độ x = {formatNum(pt.x, 2)} m
        </span>
        <span className={`font-semibold ${meta.textClass}`}>{meta.shortLabel}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 tabular-nums">
        <span className="text-slate-500">Lực cắt Q(x):</span>
        <span className="text-right font-semibold text-blue-700">{formatNum(pt.Q, 2)} kN</span>

        <span className="text-slate-500">Mô-men M(x):</span>
        <span className="text-right font-semibold text-amber-700">{formatNum(pt.M, 2)} kN·m</span>

        <span className="text-slate-500">Độ võng y(x):</span>
        <span className="text-right font-semibold text-sky-700">{formatNum(pt.y, 2)} mm</span>

        <span className="text-slate-500">Ứng suất σ(x):</span>
        <span className="text-right font-semibold text-slate-900">{formatNum(pt.sigma, 2)} MPa</span>

        <span className="text-slate-500">Hệ số an toàn:</span>
        <span className="text-right font-semibold text-emerald-700">
          {formatSafetyFactor(pt.safetyFactor)}
        </span>
      </div>
    </div>
  );
}

interface MergedCurveRow {
  delta: number;
  activeP?: number;
  [key: string]: number | undefined;
}

interface CurveTooltipEntry {
  name?: string;
  value?: number;
  color?: string;
}

interface MultiCurveTooltipProps {
  active?: boolean;
  label?: number;
  payload?: CurveTooltipEntry[];
}

function MultiCurveTooltip({ active, label, payload }: MultiCurveTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const validEntries = payload.filter((item) => typeof item.value === 'number');
  if (validEntries.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white/95 p-2.5 text-xs shadow-md backdrop-blur-xs">
      <div className="mb-1 border-b border-slate-100 pb-1 font-semibold text-slate-900 tabular-nums">
        Độ võng Δ = {formatNum(Number(label ?? 0), 2)} mm
      </div>
      <div className="space-y-0.5 tabular-nums">
        {validEntries.map((entry, idx) => (
          <div key={`${entry.name ?? idx}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? '#0d9488' }}
              />
              <span className="max-w-[140px] truncate">{entry.name}</span>
            </span>
            <span className="font-semibold text-slate-900">
              {formatNum(Number(entry.value), 2)} kN
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const AnalysisCharts: React.FC<AnalysisChartsProps> = ({
  input,
  result,
  recordedCurve,
  isAutoLoading,
  savedScenarios,
}) => {
  const { points, extremes, loadDeflectionCurve } = result;

  const peakMomentPoint = points.reduce((best, curr) =>
    Math.abs(curr.M) > Math.abs(best.M) ? curr : best
  );

  const activeCurve =
    recordedCurve && recordedCurve.length > 0 ? recordedCurve : loadDeflectionCurve;

  const currentOperatingPoint = activeCurve.reduce((best, curr) =>
    Math.abs(curr.P - input.P) < Math.abs(best.P - input.P) ? curr : best
  );

  const { mergedCurveData, maxDeltaDomain, maxPDomain } = useMemo(() => {
    const rowMap = new Map<number, MergedCurveRow>();
    const getOrCreateRow = (rawDelta: number): MergedCurveRow => {
      const key = Number(rawDelta.toFixed(4));
      let row = rowMap.get(key);
      if (!row) {
        row = { delta: key };
        rowMap.set(key, row);
      }
      return row;
    };

    let maxD = 1;
    let maxP = 10;

    for (const pt of loadDeflectionCurve) {
      maxD = Math.max(maxD, pt.delta);
      maxP = Math.max(maxP, pt.P);
    }

    for (const pt of activeCurve) {
      maxD = Math.max(maxD, pt.delta);
      maxP = Math.max(maxP, pt.P);
      const row = getOrCreateRow(pt.delta);
      row.activeP = pt.P;
    }

    savedScenarios.forEach((sc, idx) => {
      const key = `sc_${idx}`;
      for (const pt of sc.result.loadDeflectionCurve) {
        maxD = Math.max(maxD, pt.delta);
        maxP = Math.max(maxP, pt.P);
        const row = getOrCreateRow(pt.delta);
        row[key] = pt.P;
      }
    });

    const sortedRows = Array.from(rowMap.values()).sort((a, b) => a.delta - b.delta);
    return {
      mergedCurveData: sortedRows,
      maxDeltaDomain: maxD,
      maxPDomain: maxP,
    };
  }, [activeCurve, loadDeflectionCurve, savedScenarios]);

  return (
    <section className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      {/* 1. Biểu đồ lực cắt Q_y */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <div>
            <h3 className="flex items-center text-sm font-semibold text-slate-900">
              <span>Biểu đồ lực cắt Q_y(x)</span>
              <InfoTooltip
                title="Biểu đồ lực cắt Q_y"
                content="Hiển thị lực xé ngang dọc theo chiều dài thanh dầm từ trái sang phải. Đường đồ thị nhảy bậc đúng tại vị trí đặt vật nặng P."
              />
            </h3>
            <p className="text-[11px] text-slate-500">Phân bố dọc nhịp (100 điểm · đồng bộ x)</p>
          </div>
          <span className="shrink-0 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 tabular-nums">
            |Q|max = {formatNum(extremes.maxAbsQ, 1)} kN
          </span>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={points}
              syncId="utt-beam-charts"
              margin={{ top: 10, right: 12, left: -8, bottom: 8 }}
            >
              <defs>
                <linearGradient id="shearFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="x"
                type="number"
                domain={[0, input.L]}
                tickFormatter={(v) => formatNum(v, 1)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                label={{ value: 'x (m)', position: 'insideBottomRight', offset: -2, fontSize: 11, fill: '#64748b' }}
              />
              <YAxis
                tickFormatter={(v) => formatNum(v, 1)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                width={54}
              />
              <Tooltip content={<BeamPointTooltip isDuctile={input.isDuctile} />} />
              <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.2} />
              {input.P > 0 && (
                <ReferenceLine
                  x={input.a}
                  stroke="#dc2626"
                  strokeDasharray="3 3"
                  strokeOpacity={0.55}
                />
              )}
              <Area
                type="linear"
                dataKey="Q"
                name="Lực cắt Q_y"
                stroke="#1d4ed8"
                strokeWidth={2}
                fill="url(#shearFill)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Biểu đồ mô-men uốn M_x */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <div>
            <h3 className="flex items-center text-sm font-semibold text-slate-900">
              <span>Biểu đồ mô-men uốn M_x(x)</span>
              <InfoTooltip
                title="Biểu đồ mô-men uốn M_x"
                content="Cho biết chỗ nào trên thanh dầm đang bị uốn cong mạnh nhất. Chấm tròn màu nâu đánh dấu đỉnh uốn lớn nhất — cũng chính là vị trí dầm dễ gãy/hỏng nhất."
              />
            </h3>
            <p className="text-[11px] text-slate-500">Quy ước căng thớ dưới dương (+)</p>
          </div>
          <span className="shrink-0 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 tabular-nums">
            |M|max = {formatNum(extremes.maxAbsM, 1)} kN·m
          </span>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={points}
              syncId="utt-beam-charts"
              margin={{ top: 10, right: 12, left: -8, bottom: 8 }}
            >
              <defs>
                <linearGradient id="momentFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d97706" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#d97706" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="x"
                type="number"
                domain={[0, input.L]}
                tickFormatter={(v) => formatNum(v, 1)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                label={{ value: 'x (m)', position: 'insideBottomRight', offset: -2, fontSize: 11, fill: '#64748b' }}
              />
              <YAxis
                tickFormatter={(v) => formatNum(v, 1)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                width={54}
              />
              <Tooltip content={<BeamPointTooltip isDuctile={input.isDuctile} />} />
              <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.2} />
              <Area
                type="monotone"
                dataKey="M"
                name="Mô-men M_x"
                stroke="#d97706"
                strokeWidth={2}
                fill="url(#momentFill)"
                isAnimationActive={false}
              />
              {Math.abs(peakMomentPoint.M) > 1e-6 && (
                <ReferenceDot
                  x={peakMomentPoint.x}
                  y={peakMomentPoint.M}
                  r={4.5}
                  fill="#b45309"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 3. Đường cong quan hệ Tải trọng – Chuyển vị P - Δ (hỗ trợ chồng lớp kịch bản) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <div>
            <h3 className="flex items-center text-sm font-semibold text-slate-900">
              <span>Đường cong Tải trọng – Chuyển vị (P – Δ)</span>
              <InfoTooltip
                title="Đường cong Tải trọng – Chuyển vị"
                content="Theo dõi mối quan hệ giữa lực đè P (trục đứng) và độ võng Δ (trục ngang). Đường đồ thị càng dốc đứng chứng tỏ dầm càng cứng; khi đường cong nằm ngang nghĩa là dầm đã chảy dẻo."
              />
            </h3>
            <p className="text-[11px] text-slate-500">
              {recordedCurve
                ? isAutoLoading
                  ? 'Đang vẽ nối tiếp theo gia tải thời gian thực...'
                  : 'Đường cong đã ghi từ gia tải tự động'
                : savedScenarios.length > 0
                  ? `Đang so sánh ${savedScenarios.length} kịch bản đã lưu`
                  : 'Chuyển vị lớn nhất Δ (mm) theo tải tập trung P'}
            </p>
          </div>
          <span className="shrink-0 rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-semibold text-teal-700 tabular-nums">
            Δ = {formatNum(extremes.maxDeflection, 2)} mm
          </span>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={mergedCurveData}
              margin={{ top: 10, right: 16, left: -8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="delta"
                type="number"
                domain={[0, Number((maxDeltaDomain * 1.05).toFixed(2))]}
                tickFormatter={(v) => formatNum(v, 1)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                label={{ value: 'Δ (mm)', position: 'insideBottomRight', offset: -2, fontSize: 11, fill: '#64748b' }}
              />
              <YAxis
                type="number"
                domain={[0, Number((maxPDomain * 1.05).toFixed(0))]}
                tickFormatter={(v) => formatNum(v, 0)}
                tick={{ fontSize: 11, fill: '#64748b' }}
                width={54}
              />
              <Tooltip content={<MultiCurveTooltip />} />
              {savedScenarios.length > 0 && (
                <Legend
                  verticalAlign="top"
                  height={24}
                  wrapperStyle={{ fontSize: '10.5px', paddingBottom: '2px' }}
                />
              )}
              {Number.isFinite(extremes.Py) && extremes.Py > 0 && (
                <ReferenceLine
                  y={extremes.Py}
                  stroke="#d97706"
                  strokeDasharray="4 4"
                  label={{
                    value: `P_y=${formatNum(extremes.Py, 0)}`,
                    position: 'insideTopLeft',
                    fontSize: 10,
                    fill: '#b45309',
                  }}
                />
              )}

              {savedScenarios.map((sc, idx) => (
                <Line
                  key={sc.id}
                  type="monotone"
                  dataKey={`sc_${idx}`}
                  name={sc.name}
                  stroke={sc.color}
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              ))}

              <Line
                type="monotone"
                dataKey="activeP"
                name="Hiện tại"
                stroke="#0d9488"
                strokeWidth={2.5}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />

              <ReferenceDot
                x={Number(currentOperatingPoint.delta.toFixed(4))}
                y={currentOperatingPoint.P}
                r={5.5}
                fill="#dc2626"
                stroke="#ffffff"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};