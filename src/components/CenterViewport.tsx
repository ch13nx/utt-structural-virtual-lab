import React from 'react';
import {
  MATERIAL_PRESETS,
  type BeamAnalysisResult,
  type BeamInput,
} from '../engine/structuralSolver';
import {
  SUPPORT_LABELS,
  formatNum,
  formatSafetyFactor,
  getStatusMeta,
} from '../utils/formatters';
import { Viewport3D } from './Viewport3D';
import { InfoTooltip } from './InfoTooltip';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Maximize2,
  Pause,
  Play,
  ShieldAlert,
} from 'lucide-react';

export type AutoLoadState = 'idle' | 'running' | 'paused' | 'completed';

interface CenterViewportProps {
  input: BeamInput;
  result: BeamAnalysisResult;
  deformationScale: number;
  onDeformationScaleChange: (scale: number) => void;
  autoLoadState: AutoLoadState;
  onToggleAutoLoad: () => void;
}

export const CenterViewport: React.FC<CenterViewportProps> = ({
  input,
  result,
  deformationScale,
  onDeformationScaleChange,
  autoLoadState,
  onToggleAutoLoad,
}) => {
  const { extremes, reactions, sectionProps } = result;
  const statusMeta = getStatusMeta(extremes.overallStatus, input.isDuctile);
  const materialPreset = MATERIAL_PRESETS[input.materialId];

  const stressRatioPct =
    input.sigmaLimit > 0 ? Math.min(150, (extremes.maxSigma / input.sigmaLimit) * 100) : 0;

  const deflectionRatio =
    extremes.maxDeflection > 1e-6 ? Math.round((input.L * 1000) / extremes.maxDeflection) : null;

  const isRunning = autoLoadState === 'running';
  const targetFailP = Number.isFinite(extremes.Pu) && extremes.Pu > 0 ? extremes.Pu : null;
  const loadProgressPct =
    targetFailP !== null ? Math.min(100, (input.P / targetFailP) * 100) : 0;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      {/* Top Viewport Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Box className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Mô phỏng kết cấu 3D &amp; Tóm tắt thông số cực trị
            </h2>
            <p className="text-xs text-slate-500">
              {SUPPORT_LABELS[input.supportType].name} · {materialPreset.name} ·{' '}
              {input.section.type === 'rect'
                ? `Chữ nhật ${input.section.b}×${input.section.h} mm`
                : `Chữ I ${input.section.h}×${input.section.bf} mm`}{' '}
              · L = {formatNum(input.L, 2)} m
            </p>
          </div>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}
        >
          {extremes.overallStatus === 'elastic' && <CheckCircle2 className="h-3.5 w-3.5" />}
          {extremes.overallStatus === 'yielding' && <AlertTriangle className="h-3.5 w-3.5" />}
          {extremes.overallStatus === 'failure' && <ShieldAlert className="h-3.5 w-3.5" />}
          <span>{statusMeta.label}</span>
        </div>
      </div>

      {/* Three.js Pure 3D Viewport */}
      <Viewport3D input={input} result={result} deformationScale={deformationScale} />

      {/* 3D Controls Bar: Deformation Scale Slider + Auto-Load Button */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Thanh trượt Hệ số phóng đại biến dạng */}
        <div className="flex flex-1 flex-col gap-1 sm:max-w-sm">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="deformation-scale-slider"
              className="inline-flex items-center gap-1.5 font-medium text-slate-700"
            >
              <Maximize2 className="h-3.5 w-3.5 text-blue-700" />
              <span>Hệ số phóng đại biến dạng</span>
              <InfoTooltip
                title="Phóng to độ cong để dễ nhìn"
                content="Ngoài thực tế dầm thép chỉ võng vài milimét nên mắt thường khó thấy. Kéo thanh này lên 100×–200× để phóng đại hình dáng võng của thanh dầm trên mô hình 3D (không làm thay đổi kết quả tính toán)."
              />
            </label>
            <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-blue-700 tabular-nums shadow-2xs">
              {deformationScale}×
            </span>
          </div>
          <input
            id="deformation-scale-slider"
            type="range"
            min={1}
            max={300}
            step={1}
            value={deformationScale}
            onChange={(e) => onDeformationScaleChange(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-700"
          />
        </div>

        {/* Nút Chạy gia tải tự động */}
        <div className="flex flex-wrap items-center gap-2.5">
          {autoLoadState !== 'idle' && (
            <div className="min-w-[140px] text-right text-[11px] text-slate-600 tabular-nums">
              <div>
                Đang gia tải: <strong className="text-slate-900">{formatNum(input.P, 1)}</strong>
                {targetFailP !== null && ` / ${formatNum(targetFailP, 1)}`} kN
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full transition-all duration-100 ${statusMeta.barClass}`}
                  style={{ width: `${Math.min(100, loadProgressPct)}%` }}
                />
              </div>
            </div>
          )}

          <div className="inline-flex items-center">
            <button
              type="button"
              onClick={onToggleAutoLoad}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-xs transition ${isRunning
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
            >
              {isRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Dừng gia tải
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Chạy gia tải tự động
                </>
              )}
            </button>
            <InfoTooltip
              title="Thí nghiệm tăng tải tự động"
              content="Bấm nút này để máy tự động tăng dần lực P từ 0 cho tới khi thanh dầm chuyển sang màu đỏ (bị phá hủy), đồng thời vẽ đường cong quá trình chịu lực ở biểu đồ dưới."
            />
          </div>
        </div>
      </div>

      {/* Summary Extreme Metrics Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center text-[11px] font-medium text-slate-500">
            <span>Mô-men uốn cực đại |M|max</span>
            <InfoTooltip
              title="Độ uốn cong lớn nhất"
              content="Đo lực làm cong thanh dầm tại điểm chịu uốn mạnh nhất. Vị trí x này chính là điểm yếu nhất mà thanh dầm sẽ gãy hoặc chảy dẻo đầu tiên."
            />
          </div>
          <div className="mt-1 text-lg font-bold text-amber-700 tabular-nums">
            {formatNum(extremes.maxAbsM, 2)}{' '}
            <span className="text-xs font-medium text-slate-500">kN·m</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            Tại x = {formatNum(extremes.xAtMaxM, 2)} m
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center text-[11px] font-medium text-slate-500">
            <span>Lực cắt cực đại |Q|max</span>
            <InfoTooltip
              title="Lực xé ngang lớn nhất"
              content="Đo lực có xu hướng cắt đứt ngang thanh dầm (giống như lưỡi kéo cắt ngang), thường lớn nhất ở ngay sát các gối đỡ hai đầu."
            />
          </div>
          <div className="mt-1 text-lg font-bold text-blue-700 tabular-nums">
            {formatNum(extremes.maxAbsQ, 2)}{' '}
            <span className="text-xs font-medium text-slate-500">kN</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            Tại x = {formatNum(extremes.xAtMaxQ, 2)} m
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center text-[11px] font-medium text-slate-500">
            <span>Độ võng lớn nhất f_max</span>
            <InfoTooltip
              title="Độ võng xuống (mm)"
              content="Khoảng cách tính bằng milimét mà điểm giữa thanh dầm bị lún/võng xuống dưới tác dụng của tải trọng."
            />
          </div>
          <div className="mt-1 text-lg font-bold text-sky-700 tabular-nums">
            {formatNum(extremes.maxDeflection, 2)}{' '}
            <span className="text-xs font-medium text-slate-500">mm</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
            {deflectionRatio ? `Tỷ lệ ~ L/${deflectionRatio}` : 'Chưa có biến dạng'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex items-center text-[11px] font-medium text-slate-500">
            <span>Ứng suất cực đại σ_max</span>
            <InfoTooltip
              title="Mức độ căng thẳng bên trong vật liệu"
              content="Đo độ căng kéo/nén lớn nhất bên trong thớ vật liệu (MPa). Nếu số này vượt quá giới hạn của vật liệu, thanh dầm sẽ chuyển màu đỏ và hỏng."
            />
          </div>
          <div className={`mt-1 text-lg font-bold tabular-nums ${statusMeta.textClass}`}>
            {formatNum(extremes.maxSigma, 2)}{' '}
            <span className="text-xs font-medium text-slate-500">MPa</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full transition-all duration-150 ${statusMeta.barClass}`}
              style={{ width: `${Math.min(100, stressRatioPct)}%` }}
            />
          </div>
        </div>

        <div
          className={`col-span-2 rounded-lg border p-3 sm:col-span-1 ${statusMeta.borderClass} ${extremes.overallStatus === 'elastic'
            ? 'bg-emerald-50/50'
            : extremes.overallStatus === 'yielding'
              ? 'bg-amber-50/60'
              : 'bg-red-50/60'
            }`}
        >
          <div className="flex items-center text-[11px] font-medium text-slate-600">
            <span>Hệ số an toàn n</span>
            <InfoTooltip
              title="Hệ số an toàn n"
              content="Cho biết thanh dầm còn chịu thêm được bao nhiêu lần tải nữa trước khi hỏng. Nếu n ≥ 1,0 là An toàn; nếu n < 1,0 là Quá tải / Phá hủy."
            />
          </div>
          <div className={`mt-1 text-lg font-bold tabular-nums ${statusMeta.textClass}`}>
            {formatSafetyFactor(extremes.minSafetyFactor)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
            P_chảy = {formatNum(extremes.Py, 1)} kN
          </div>
        </div>
      </div>

      {/* Reactions & Limit Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
          <span>
            <strong className="text-slate-900">Phản lực gối A:</strong> R_A ={' '}
            {formatNum(reactions.RA, 2)} kN
            {input.supportType !== 'simple' && `, M_A = ${formatNum(reactions.MA, 2)} kN·m`}
          </span>
          {input.supportType !== 'cantilever' && (
            <span>
              <strong className="text-slate-900">Gối B:</strong> R_B ={' '}
              {formatNum(reactions.RB, 2)} kN
              {input.supportType === 'fixed-fixed' && `, M_B = ${formatNum(reactions.MB, 2)} kN·m`}
            </span>
          )}
        </div>
        <div className="text-[11px] text-slate-500 tabular-nums">
          W_x = {formatNum(sectionProps.Wx / 1e3, 1)} cm³ · Giới hạn {materialPreset.limitSymbol} ={' '}
          {formatNum(input.sigmaLimit, 1)} MPa · P_phá hủy = {formatNum(extremes.Pu, 1)} kN
        </div>
      </div>
    </div>
  );
};