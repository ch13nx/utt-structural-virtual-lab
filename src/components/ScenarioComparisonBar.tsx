import React, { useState } from 'react';
import { MAX_SAVED_SCENARIOS, type SavedScenario } from '../types/lab';
import { MATERIAL_PRESETS } from '../engine/structuralSolver';
import {
  SUPPORT_LABELS,
  formatNum,
  formatSafetyFactor,
  getStatusMeta,
} from '../utils/formatters';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Trash2,
} from 'lucide-react';

interface ScenarioComparisonBarProps {
  scenarios: SavedScenario[];
  onSaveScenario: (customName?: string) => void;
  onSelectScenario: (scenario: SavedScenario) => void;
  onDeleteScenario: (id: string) => void;
}

function formatDeltaPct(
  baseVal: number | null | undefined,
  compareVal: number | null | undefined,
  lowerIsBetter: boolean
): { text: string; tone: 'better' | 'worse' | 'neutral' } | null {
  if (
    baseVal == null ||
    compareVal == null ||
    !Number.isFinite(baseVal) ||
    !Number.isFinite(compareVal) ||
    Math.abs(baseVal) < 1e-6
  ) {
    return null;
  }
  const pct = ((compareVal - baseVal) / Math.abs(baseVal)) * 100;
  if (Math.abs(pct) < 0.05) {
    return { text: '0,0% (Bằng nhau)', tone: 'neutral' };
  }
  const isBetter = lowerIsBetter ? pct < 0 : pct > 0;
  const sign = pct > 0 ? '+' : '-';
  return {
    text: `${sign}${formatNum(Math.abs(pct), 1)}%`,
    tone: isBetter ? 'better' : 'worse',
  };
}

function DeltaBadge({
  baseVal,
  compareVal,
  lowerIsBetter,
}: {
  baseVal: number | null | undefined;
  compareVal: number | null | undefined;
  lowerIsBetter: boolean;
}) {
  const delta = formatDeltaPct(baseVal, compareVal, lowerIsBetter);
  if (!delta) {
    return <span className="text-[11px] text-slate-400">—</span>;
  }
  const styleClass =
    delta.tone === 'better'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : delta.tone === 'worse'
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-slate-100 text-slate-600 border-slate-200';

  return (
    <span
      className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${styleClass}`}
    >
      {delta.text}
    </span>
  );
}

export const ScenarioComparisonBar: React.FC<ScenarioComparisonBarProps> = ({
  scenarios,
  onSaveScenario,
  onSelectScenario,
  onDeleteScenario,
}) => {
  const [nameInput, setNameInput] = useState('');
  const [showTable, setShowTable] = useState(true);
  const isFull = scenarios.length >= MAX_SAVED_SCENARIOS;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFull) return;
    onSaveScenario(nameInput.trim() || undefined);
    setNameInput('');
    setShowTable(true);
  };

  const sc1 = scenarios[0];
  const sc2 = scenarios[1];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
      {/* Header & Nút lưu */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-purple-700">
            <Layers className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                Công cụ So sánh Kịch bản (P – Δ)
              </h3>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                {scenarios.length}/{MAX_SAVED_SCENARIOS}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Lưu từ 2 kịch bản trở lên để xuất bảng đối chiếu thông số và vẽ chồng đường cong P – Δ
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            disabled={isFull}
            placeholder="Tên kịch bản (tùy chọn)..."
            className="w-48 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isFull}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            title={
              isFull
                ? 'Đã đạt tối đa 4 kịch bản, hãy xóa bớt để lưu mới'
                : 'Lưu kịch bản hiện tại'
            }
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Lưu kịch bản hiện tại
          </button>
        </form>
      </div>

      {/* Danh sách thẻ kịch bản đã lưu */}
      {scenarios.length > 0 && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {scenarios.map((sc) => {
            const mat = MATERIAL_PRESETS[sc.input.materialId];
            return (
              <div
                key={sc.id}
                className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: sc.color }}
                    />
                    <span
                      className="truncate text-xs font-semibold text-slate-900"
                      title={sc.name}
                    >
                      {sc.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onSelectScenario(sc)}
                      className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-blue-700 hover:border-blue-300 hover:bg-blue-50"
                      title="Nạp thông số kịch bản này vào phòng thí nghiệm"
                    >
                      <Check className="h-3 w-3" />
                      Chọn
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteScenario(sc.id)}
                      className="rounded border border-slate-200 bg-white p-1 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      title="Xóa kịch bản này"
                      aria-label={`Xóa ${sc.name}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 tabular-nums">
                  {SUPPORT_LABELS[sc.input.supportType].short} · {mat.name} · L=
                  {formatNum(sc.input.L, 1)}m
                  <div className="mt-0.5 text-slate-500">
                    P_u = {formatNum(sc.result.extremes.Pu, 1)} kN · f_max ={' '}
                    {formatNum(sc.result.extremes.maxDeflection, 2)} mm
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bảng đối chiếu chi tiết tự động hiện khi có từ 2 kịch bản trở lên */}
      {scenarios.length >= 2 && sc1 && sc2 && (
        <div className="mt-3.5 rounded-lg border border-slate-200 bg-slate-50/50">
          <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
            <span className="text-xs font-semibold text-slate-800">
              Bảng đối chiếu chi tiết các kịch bản đã lưu
            </span>
            <button
              type="button"
              onClick={() => setShowTable((v) => !v)}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
            >
              {showTable ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  Thu gọn bảng
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  Mở bảng đối chiếu
                </>
              )}
            </button>
          </div>

          {showTable && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-semibold text-slate-700">
                    <th className="px-3 py-2">Chỉ tiêu so sánh</th>
                    {scenarios.map((sc) => (
                      <th key={sc.id} className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: sc.color }}
                          />
                          <span className="max-w-[150px] truncate" title={sc.name}>
                            {sc.name}
                          </span>
                        </div>
                      </th>
                    ))}
                    <th className="px-3 py-2 text-right whitespace-nowrap">
                      Chênh lệch (KB2 vs KB1)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 bg-white tabular-nums">
                  {/* Nhóm thông số đầu vào */}
                  <tr>
                    <td className="px-3 py-1.5 font-medium text-slate-600">Sơ đồ liên kết</td>
                    {scenarios.map((sc) => (
                      <td key={sc.id} className="px-3 py-1.5 text-slate-800">
                        {SUPPORT_LABELS[sc.input.supportType].short} (L ={' '}
                        {formatNum(sc.input.L, 1)} m)
                      </td>
                    ))}
                    <td className="px-3 py-1.5 text-right text-[11px] text-slate-400">—</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-1.5 font-medium text-slate-600">Vật liệu kết cấu</td>
                    {scenarios.map((sc) => (
                      <td key={sc.id} className="px-3 py-1.5 text-slate-800">
                        {MATERIAL_PRESETS[sc.input.materialId].name}
                      </td>
                    ))}
                    <td className="px-3 py-1.5 text-right text-[11px] text-slate-400">—</td>
                  </tr>

                  <tr>
                    <td className="px-3 py-1.5 font-medium text-slate-600">
                      Tiết diện &amp; Mô-men chống uốn W_x
                    </td>
                    {scenarios.map((sc) => (
                      <td key={sc.id} className="px-3 py-1.5 text-slate-800">
                        {sc.input.section.type === 'rect'
                          ? `CN ${sc.input.section.b}×${sc.input.section.h} mm`
                          : `Chữ I ${sc.input.section.h}×${sc.input.section.bf} mm`}{' '}
                        <span className="text-slate-500">
                          ({formatNum(sc.result.sectionProps.Wx / 1e3, 1)} cm³)
                        </span>
                      </td>
                    ))}
                    <td className="px-3 py-1.5 text-right">
                      <DeltaBadge
                        baseVal={sc1.result.sectionProps.Wx}
                        compareVal={sc2.result.sectionProps.Wx}
                        lowerIsBetter={false}
                      />
                    </td>
                  </tr>

                  <tr>
                    <td className="px-3 py-1.5 font-medium text-slate-600">Tải trọng tác dụng</td>
                    {scenarios.map((sc) => (
                      <td key={sc.id} className="px-3 py-1.5 text-slate-800">
                        P = {formatNum(sc.input.P, 1)} kN; q = {formatNum(sc.input.q, 1)} kN/m
                      </td>
                    ))}
                    <td className="px-3 py-1.5 text-right text-[11px] text-slate-400">—</td>
                  </tr>

                  {/* Nhóm kết quả nội lực & bền */}
                  <tr className="bg-slate-50/40">
                    <td className="px-3 py-1.5 font-medium text-slate-700">
                      Mô-men uốn cực đại |M|_max
                    </td>
                    {scenarios.map((sc) => (
                      <td key={sc.id} className="px-3 py-1.5 font-semibold text-amber-700">
                        {formatNum(sc.result.extremes.maxAbsM, 2)} kN·m
                      </td>
                    ))}
                    <td className="px-3 py-1.5 text-right">
                      <DeltaBadge
                        baseVal={sc1.result.extremes.maxAbsM}
                        compareVal={sc2.result.extremes.maxAbsM}
                        lowerIsBetter={true}
                      />
                    </td>
                  </tr>

                  <tr className="bg-slate-50/40">
                    <td className="px-3 py-1.5 font-medium text-slate-700">
                      Độ võng lớn nhất f_max
                    </td>
                    {scenarios.map((sc) => (
                      <td key={sc.id} className="px-3 py-1.5 font-semibold text-sky-700">
                        {formatNum(sc.result.extremes.maxDeflection, 2)} mm
                      </td>
                    ))}
                    <td className="px-3 py-1.5 text-right">
                      <DeltaBadge
                        baseVal={sc1.result.extremes.maxDeflection}
                        compareVal={sc2.result.extremes.maxDeflection}
                        lowerIsBetter={true}
                      />
                    </td>
                  </tr>

                  <tr className="bg-slate-50/40">
                    <td className="px-3 py-1.5 font-medium text-slate-700">
                      Ứng suất pháp cực đại σ_max
                    </td>
                    {scenarios.map((sc) => {
                      const meta = getStatusMeta(
                        sc.result.extremes.overallStatus,
                        sc.input.isDuctile
                      );
                      return (
                        <td
                          key={sc.id}
                          className={`px-3 py-1.5 font-semibold ${meta.textClass}`}
                        >
                          {formatNum(sc.result.extremes.maxSigma, 2)} MPa
                        </td>
                      );
                    })}
                    <td className="px-3 py-1.5 text-right">
                      <DeltaBadge
                        baseVal={sc1.result.extremes.maxSigma}
                        compareVal={sc2.result.extremes.maxSigma}
                        lowerIsBetter={true}
                      />
                    </td>
                  </tr>

                  <tr className="bg-slate-50/40">
                    <td className="px-3 py-1.5 font-medium text-slate-700">
                      Tải phá hủy giới hạn P_u
                    </td>
                    {scenarios.map((sc) => (
                      <td key={sc.id} className="px-3 py-1.5 font-semibold text-slate-900">
                        {formatNum(sc.result.extremes.Pu, 1)} kN
                      </td>
                    ))}
                    <td className="px-3 py-1.5 text-right">
                      <DeltaBadge
                        baseVal={sc1.result.extremes.Pu}
                        compareVal={sc2.result.extremes.Pu}
                        lowerIsBetter={false}
                      />
                    </td>
                  </tr>

                  <tr className="bg-slate-50/40">
                    <td className="px-3 py-1.5 font-medium text-slate-700">
                      Hệ số an toàn n &amp; Trạng thái
                    </td>
                    {scenarios.map((sc) => {
                      const meta = getStatusMeta(
                        sc.result.extremes.overallStatus,
                        sc.input.isDuctile
                      );
                      return (
                        <td key={sc.id} className="px-3 py-1.5">
                          <span className={`font-bold ${meta.textClass}`}>
                            n = {formatSafetyFactor(sc.result.extremes.minSafetyFactor)}
                          </span>{' '}
                          <span className="text-[11px] text-slate-500">({meta.shortLabel})</span>
                        </td>
                      );
                    })}
                    <td className="px-3 py-1.5 text-right">
                      <DeltaBadge
                        baseVal={sc1.result.extremes.minSafetyFactor}
                        compareVal={sc2.result.extremes.minSafetyFactor}
                        lowerIsBetter={false}
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
};