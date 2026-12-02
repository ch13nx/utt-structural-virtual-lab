import React, { useState } from 'react';
import { MAX_SAVED_SCENARIOS, type SavedScenario } from '../types/lab';
import { MATERIAL_PRESETS } from '../engine/structuralSolver';
import { SUPPORT_LABELS, formatNum } from '../utils/formatters';
import { BookmarkPlus, Check, Layers, Trash2 } from 'lucide-react';

interface ScenarioComparisonBarProps {
  scenarios: SavedScenario[];
  onSaveScenario: (customName?: string) => void;
  onSelectScenario: (scenario: SavedScenario) => void;
  onDeleteScenario: (id: string) => void;
}

export const ScenarioComparisonBar: React.FC<ScenarioComparisonBarProps> = ({
  scenarios,
  onSaveScenario,
  onSelectScenario,
  onDeleteScenario,
}) => {
  const [nameInput, setNameInput] = useState('');
  const isFull = scenarios.length >= MAX_SAVED_SCENARIOS;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFull) return;
    onSaveScenario(nameInput.trim() || undefined);
    setNameInput('');
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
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
              Lưu tối đa 4 kịch bản để vẽ chồng đường cong tải trọng – chuyển vị trên cùng biểu đồ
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
            title={isFull ? 'Đã đạt tối đa 4 kịch bản, hãy xóa bớt để lưu mới' : 'Lưu kịch bản hiện tại'}
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Lưu kịch bản hiện tại
          </button>
        </form>
      </div>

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
                    <span className="truncate text-xs font-semibold text-slate-900" title={sc.name}>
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
                  {SUPPORT_LABELS[sc.input.supportType].short} · {mat.name} · L={formatNum(sc.input.L, 1)}m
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
    </section>
  );
};
