import React from 'react';
import {
  MATERIAL_PRESETS,
  type BeamInput,
  type MaterialId,
  type SectionProperties,
  type SectionType,
  type SupportType,
} from '../engine/structuralSolver';
import { formatNum } from '../utils/formatters';
import { InfoTooltip } from './InfoTooltip';
import { Crosshair, Layers, RotateCcw, Ruler, Sliders, Weight } from 'lucide-react';

export interface ExperimentPreset {
  id: string;
  label: string;
  input: BeamInput;
}

export const EXPERIMENT_PRESETS: ExperimentPreset[] = [
  {
    id: 'steel-simple',
    label: 'Dầm thép CT3 đơn giản',
    input: {
      supportType: 'simple',
      L: 4,
      section: { type: 'i-beam', h: 300, bf: 150, tw: 8, tf: 12 },
      materialId: 'steel-ct3',
      E: MATERIAL_PRESETS['steel-ct3'].E,
      sigmaLimit: MATERIAL_PRESETS['steel-ct3'].sigmaLimit,
      isDuctile: true,
      P: 140,
      a: 2,
      q: 15,
    },
  },
  {
    id: 'concrete-cantilever',
    label: 'Công-xôn bê tông B25',
    input: {
      supportType: 'cantilever',
      L: 3,
      section: { type: 'rect', b: 220, h: 400 },
      materialId: 'concrete-b25',
      E: MATERIAL_PRESETS['concrete-b25'].E,
      sigmaLimit: MATERIAL_PRESETS['concrete-b25'].sigmaLimit,
      isDuctile: false,
      P: 12,
      a: 3,
      q: 6,
    },
  },
  {
    id: 'fixed-i-beam',
    label: 'Dầm chữ I hai đầu ngàm',
    input: {
      supportType: 'fixed-fixed',
      L: 6,
      section: { type: 'i-beam', h: 350, bf: 175, tw: 9, tf: 14 },
      materialId: 'steel-ct3',
      E: MATERIAL_PRESETS['steel-ct3'].E,
      sigmaLimit: MATERIAL_PRESETS['steel-ct3'].sigmaLimit,
      isDuctile: true,
      P: 260,
      a: 2.5,
      q: 25,
    },
  },
  {
    id: 'aluminum-rect',
    label: 'Dầm hợp kim nhôm',
    input: {
      supportType: 'simple',
      L: 3.5,
      section: { type: 'rect', b: 120, h: 220 },
      materialId: 'aluminum',
      E: MATERIAL_PRESETS['aluminum'].E,
      sigmaLimit: MATERIAL_PRESETS['aluminum'].sigmaLimit,
      isDuctile: true,
      P: 55,
      a: 1.75,
      q: 8,
    },
  },
];

interface ControlPanelProps {
  input: BeamInput;
  sectionProps: SectionProperties;
  maxPLimit: number;
  onChange: (next: BeamInput) => void;
  onReset: () => void;
}

interface SliderRowProps {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  tooltip?: { title: string; content: string };
  onChange: (val: number) => void;
}

function SliderRow({
  label,
  unit,
  value,
  min,
  max,
  step,
  tooltip,
  onChange,
}: SliderRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center font-medium text-slate-700">
          {label}
          {tooltip && <InfoTooltip title={tooltip.title} content={tooltip.content} />}
        </span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            value={Number(value.toFixed(2))}
            min={min}
            max={max}
            step={step}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (!Number.isNaN(parsed)) {
                onChange(Math.min(max, Math.max(min, parsed)));
              }
            }}
            className="w-18 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-right text-xs font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
          />
          <span className="w-9 text-[11px] text-slate-500">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-700"
      />
    </div>
  );
}

function SupportIcon({ type, active }: { type: SupportType; active: boolean }) {
  const stroke = active ? '#1d4ed8' : '#475569';
  return (
    <svg viewBox="0 0 80 34" className="h-7 w-full">
      {type === 'simple' && (
        <>
          <line x1="12" y1="16" x2="68" y2="16" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
          <polygon points="12,17 7,26 17,26" fill="none" stroke={stroke} strokeWidth="1.6" />
          <line x1="5" y1="28" x2="19" y2="28" stroke={stroke} strokeWidth="1.4" />
          <polygon points="68,17 63,25 73,25" fill="none" stroke={stroke} strokeWidth="1.6" />
          <circle cx="65" cy="27.5" r="1.5" fill={stroke} />
          <circle cx="71" cy="27.5" r="1.5" fill={stroke} />
          <line x1="61" y1="30" x2="75" y2="30" stroke={stroke} strokeWidth="1.4" />
        </>
      )}
      {type === 'cantilever' && (
        <>
          <line x1="14" y1="6" x2="14" y2="28" stroke={stroke} strokeWidth="2.5" />
          <path d="M14 9 L9 13 M14 15 L9 19 M14 21 L9 25" stroke={stroke} strokeWidth="1.4" />
          <line x1="14" y1="17" x2="68" y2="17" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {type === 'fixed-fixed' && (
        <>
          <line x1="14" y1="6" x2="14" y2="28" stroke={stroke} strokeWidth="2.5" />
          <path d="M14 9 L9 13 M14 15 L9 19 M14 21 L9 25" stroke={stroke} strokeWidth="1.4" />
          <line x1="66" y1="6" x2="66" y2="28" stroke={stroke} strokeWidth="2.5" />
          <path d="M66 9 L71 13 M66 15 L71 19 M66 21 L71 25" stroke={stroke} strokeWidth="1.4" />
          <line x1="14" y1="17" x2="66" y2="17" stroke={stroke} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  input,
  sectionProps,
  maxPLimit,
  onChange,
  onReset,
}) => {
  const handleSupportChange = (supportType: SupportType) => {
    const nextA =
      supportType === 'cantilever' && input.a === input.L / 2 ? input.L : Math.min(input.a, input.L);
    onChange({ ...input, supportType, a: nextA });
  };

  const handleLengthChange = (nextL: number) => {
    const ratio = input.L > 0 ? input.a / input.L : 0.5;
    onChange({
      ...input,
      L: nextL,
      a: Number((ratio * nextL).toFixed(2)),
    });
  };

  const handleSectionTypeChange = (type: SectionType) => {
    if (type === input.section.type) return;
    if (type === 'rect') {
      onChange({
        ...input,
        section: { type: 'rect', b: 200, h: input.section.h },
      });
    } else {
      const h = Math.max(150, input.section.h);
      onChange({
        ...input,
        section: { type: 'i-beam', h, bf: 150, tw: 8, tf: 12 },
      });
    }
  };

  const handleMaterialChange = (materialId: MaterialId) => {
    const preset = MATERIAL_PRESETS[materialId];
    onChange({
      ...input,
      materialId,
      E: preset.E,
      sigmaLimit: preset.sigmaLimit,
      isDuctile: preset.isDuctile,
    });
  };

  const currentMaterialPreset = MATERIAL_PRESETS[input.materialId];

  return (
    <aside className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      {/* Header & Presets */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-blue-700" />
          <h2 className="text-sm font-semibold text-slate-900">Thông số thí nghiệm</h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          title="Khôi phục thông số mặc định"
        >
          <RotateCcw className="h-3 w-3" />
          Đặt lại
        </button>
      </div>

      {/* Quick Presets */}
      <div>
        <div className="mb-1.5 flex items-center text-xs font-medium text-slate-500">
          <span>Kịch bản mẫu nhanh</span>
          <InfoTooltip
            title="Kịch bản mẫu nhanh"
            content="Bấm vào 1 trong 4 nút dưới đây để nạp nhanh bộ thông số có sẵn (vật liệu, kích thước, lực) mà không cần chỉnh tay từng thanh trượt."
          />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {EXPERIMENT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange(preset.input)}
              className="rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-800"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Sơ đồ liên kết */}
      <section className="space-y-2 border-t border-slate-100 pt-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <Ruler className="h-3.5 w-3.5 text-blue-700" />
          <span>1. Sơ đồ liên kết &amp; Nhịp dầm</span>
          <InfoTooltip
            title="Sơ đồ liên kết dầm"
            content="Cách thanh dầm được đỡ ở hai đầu: 'Đơn giản' là gác lên 2 gối đỡ; 'Công-xôn' là ngàm chặt 1 đầu, đầu kia tự do (giống mái hiên/ban công); '2 đầu ngàm' là khóa chặt cả 2 đầu nên cứng nhất."
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: 'simple', label: 'Đơn giản' },
              { id: 'cantilever', label: 'Công-xôn' },
              { id: 'fixed-fixed', label: '2 đầu ngàm' },
            ] as const
          ).map((item) => {
            const active = input.supportType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSupportChange(item.id)}
                className={`flex flex-col items-center rounded-lg border p-1.5 transition ${active
                  ? 'border-blue-600 bg-blue-50/80 text-blue-800 shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
              >
                <SupportIcon type={item.id} active={active} />
                <span className="mt-0.5 text-[11px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>

        <SliderRow
          label="Chiều dài nhịp L"
          unit="m"
          value={input.L}
          min={1}
          max={12}
          step={0.2}
          tooltip={{
            title: 'Chiều dài nhịp L (mét)',
            content: 'Khoảng cách giữa hai đầu thanh dầm. Dầm càng dài thì càng dễ bị võng khi chịu tải.',
          }}
          onChange={handleLengthChange}
        />
      </section>

      {/* 2. Tiết diện */}
      <section className="space-y-2.5 border-t border-slate-100 pt-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Layers className="h-3.5 w-3.5 text-blue-700" />
            <span>2. Hình học mặt cắt ngang</span>
            <InfoTooltip
              title="Hình dạng mặt cắt thanh dầm"
              content="Nếu cưa ngang thanh dầm ra, bạn sẽ thấy hình chữ nhật đặc hoặc hình chữ I. Thép chữ I nhẹ hơn nhưng chống uốn cực tốt nhờ tập trung vật liệu ở hai cánh trên và dưới."
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => handleSectionTypeChange('rect')}
            className={`rounded-md py-1 text-xs font-medium transition ${input.section.type === 'rect'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Chữ nhật (b × h)
          </button>
          <button
            type="button"
            onClick={() => handleSectionTypeChange('i-beam')}
            className={`rounded-md py-1 text-xs font-medium transition ${input.section.type === 'i-beam'
              ? 'bg-white text-blue-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Thép hình chữ I
          </button>
        </div>

        {input.section.type === 'rect' ? (
          <div className="space-y-2">
            <SliderRow
              label="Bề rộng b"
              unit="mm"
              value={input.section.b}
              min={50}
              max={600}
              step={10}
              tooltip={{
                title: 'Bề rộng b (mm)',
                content: 'Chiều ngang của mặt cắt thanh dầm hình chữ nhật.',
              }}
              onChange={(b) =>
                onChange({ ...input, section: { type: 'rect', b, h: input.section.h } })
              }
            />
            <SliderRow
              label="Chiều cao h"
              unit="mm"
              value={input.section.h}
              min={80}
              max={900}
              step={10}
              tooltip={{
                title: 'Chiều cao h (mm)',
                content: 'Độ dày theo phương đứng của thanh dầm. Tăng chiều cao h giúp thanh dầm cứng lên gấp nhiều lần.',
              }}
              onChange={(h) =>
                onChange({
                  ...input,
                  section: {
                    type: 'rect',
                    b: input.section.type === 'rect' ? input.section.b : 200,
                    h,
                  },
                })
              }
            />
          </div>
        ) : (
          <div className="space-y-2">
            <SliderRow
              label="Chiều cao h"
              unit="mm"
              value={input.section.h}
              min={120}
              max={800}
              step={10}
              tooltip={{
                title: 'Chiều cao tổng h (mm)',
                content: 'Chiều cao từ mép dưới lên mép trên của thanh thép chữ I. Thông số quan trọng nhất quyết định độ cứng chống uốn.',
              }}
              onChange={(h) => {
                if (input.section.type !== 'i-beam') return;
                const tf = Math.min(input.section.tf, Math.floor(h / 2) - 4);
                onChange({ ...input, section: { ...input.section, h, tf } });
              }}
            />
            <SliderRow
              label="Bề rộng cánh bf"
              unit="mm"
              value={input.section.bf}
              min={60}
              max={450}
              step={5}
              tooltip={{
                title: 'Bề rộng bản cánh bf (mm)',
                content: 'Chiều ngang của hai thanh cánh nằm ngang ở trên cùng và dưới cùng chữ I.',
              }}
              onChange={(bf) => {
                if (input.section.type !== 'i-beam') return;
                const tw = Math.min(input.section.tw, bf - 4);
                onChange({ ...input, section: { ...input.section, bf, tw } });
              }}
            />
            <SliderRow
              label="Bề dày bụng tw"
              unit="mm"
              value={input.section.tw}
              min={4}
              max={Math.min(40, input.section.bf - 4)}
              step={1}
              tooltip={{
                title: 'Bề dày bản bụng tw (mm)',
                content: 'Độ dày phần vách đứng ở giữa nối hai cánh trên và dưới của chữ I.',
              }}
              onChange={(tw) => {
                if (input.section.type !== 'i-beam') return;
                onChange({ ...input, section: { ...input.section, tw } });
              }}
            />
            <SliderRow
              label="Bề dày cánh tf"
              unit="mm"
              value={input.section.tf}
              min={5}
              max={Math.min(50, Math.floor(input.section.h / 2) - 4)}
              step={1}
              tooltip={{
                title: 'Bề dày bản cánh tf (mm)',
                content: 'Độ dày của hai phần cánh nằm ngang trên và dưới chữ I.',
              }}
              onChange={(tf) => {
                if (input.section.type !== 'i-beam') return;
                onChange({ ...input, section: { ...input.section, tf } });
              }}
            />
          </div>
        )}

        {/* Đặc trưng hình học tự động tính */}
        <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px]">
          <div>
            <div className="flex items-center text-slate-500">
              <span>Diện tích A</span>
              <InfoTooltip
                title="Diện tích mặt cắt A"
                content="Tổng diện tích phần vật liệu khi cắt ngang thanh dầm (tính bằng cm²). Quyết định khối lượng vật liệu sử dụng."
              />
            </div>
            <div className="font-semibold text-slate-900 tabular-nums">
              {formatNum(sectionProps.A / 100, 1)} cm²
            </div>
          </div>
          <div>
            <div className="flex items-center text-slate-500">
              <span>Quán tính Ix</span>
              <InfoTooltip
                title="Mô-men quán tính Ix"
                content="Chỉ số đo độ chống võng do hình dáng tiết diện mang lại. Số Ix càng lớn thì thanh dầm càng ít bị võng."
              />
            </div>
            <div className="font-semibold text-slate-900 tabular-nums">
              {formatNum(sectionProps.Ix / 1e4, 1)} cm⁴
            </div>
          </div>
          <div>
            <div className="flex items-center text-slate-500">
              <span>Chống uốn Wx</span>
              <InfoTooltip
                title="Mô-men chống uốn Wx"
                content="Chỉ số đo khả năng chịu uốn của hình dáng tiết diện. Số Wx càng lớn thì dầm chịu được lực nặng càng cao mà không gãy."
              />
            </div>
            <div className="font-semibold text-slate-900 tabular-nums">
              {formatNum(sectionProps.Wx / 1e3, 1)} cm³
            </div>
          </div>
        </div>
      </section>

      {/* 3. Vật liệu */}
      <section className="space-y-2.5 border-t border-slate-100 pt-3">
        <div className="flex items-center text-xs font-semibold text-slate-800">
          <span>3. Đặc trưng vật liệu</span>
          <InfoTooltip
            title="Chọn chất liệu làm dầm"
            content="Thép CT3 vừa cứng vừa dẻo dai; Bê tông B25 chịu nén tốt nhưng chịu kéo/uốn kém (dễ nứt giòn nếu không có cốt thép); Hợp kim nhôm nhẹ nhưng dễ võng hơn thép."
          />
        </div>
        <select
          value={input.materialId}
          onChange={(e) => handleMaterialChange(e.target.value as MaterialId)}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none"
        >
          {(Object.keys(MATERIAL_PRESETS) as MaterialId[]).map((id) => (
            <option key={id} value={id}>
              {MATERIAL_PRESETS[id].name}
            </option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 flex items-center text-[11px] text-slate-500">
              <span>Mô-đun đàn hồi E (MPa)</span>
              <InfoTooltip
                title="Mô-đun đàn hồi E"
                content="Đo độ cứng của bản thân chất liệu. Ví dụ: E của thép là 210.000 MPa (cứng gấp 7 lần bê tông), nên cùng kích thước thì dầm thép võng ít hơn nhiều."
              />
            </label>
            <input
              type="number"
              min={1000}
              max={500000}
              step={1000}
              value={input.E}
              onChange={(e) => {
                const E = parseFloat(e.target.value);
                if (!Number.isNaN(E) && E > 0) {
                  onChange({ ...input, materialId: 'custom', E });
                }
              }}
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center text-[11px] text-slate-500">
              <span>Giới hạn {currentMaterialPreset.limitSymbol} (MPa)</span>
              <InfoTooltip
                title="Giới hạn bền / chảy của vật liệu"
                content="Mức chịu đựng tối đa của chất liệu. Khi lực đè làm ứng suất bên trong dầm vượt quá con số này, thanh dầm sẽ chuyển màu đỏ (bị cong vĩnh viễn hoặc gãy)."
              />
            </label>
            <input
              type="number"
              min={1}
              max={2000}
              step={0.5}
              value={input.sigmaLimit}
              onChange={(e) => {
                const sigmaLimit = parseFloat(e.target.value);
                if (!Number.isNaN(sigmaLimit) && sigmaLimit > 0) {
                  onChange({ ...input, materialId: 'custom', sigmaLimit });
                }
              }}
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {input.materialId === 'custom' && (
          <div className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px]">
            <span className="text-slate-600">Ứng xử phá hủy:</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => onChange({ ...input, isDuctile: true })}
                className={`rounded px-2 py-0.5 font-medium ${input.isDuctile ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
                  }`}
              >
                Dẻo
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...input, isDuctile: false })}
                className={`rounded px-2 py-0.5 font-medium ${!input.isDuctile ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'
                  }`}
              >
                Giòn
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 4. Tải trọng */}
      <section className="space-y-2.5 border-t border-slate-100 pt-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <Weight className="h-3.5 w-3.5 text-blue-700" />
          <span>4. Tải trọng tác dụng</span>
          <InfoTooltip
            title="Lực nặng tác dụng lên dầm"
            content="Bạn có thể đặt đồng thời lực tập trung P (mũi tên đỏ trên hình 3D) và tải rải đều q (hàng mũi tên xanh dương) để mô phỏng sức nặng thực tế."
          />
        </div>

        <SliderRow
          label="Tải tập trung P"
          unit="kN"
          value={input.P}
          min={0}
          max={maxPLimit}
          step={1}
          tooltip={{
            title: 'Tải tập trung P (kN)',
            content: 'Sức nặng đặt dồn tại một điểm duy nhất trên dầm (10 kN tương đương khoảng 1 tấn). Biểu diễn bằng mũi tên màu đỏ trên mô hình 3D.',
          }}
          onChange={(P) => onChange({ ...input, P })}
        />

        <div className="space-y-1.5">
          <SliderRow
            label="Vị trí đặt lực a"
            unit="m"
            value={input.a}
            min={0}
            max={input.L}
            step={0.05}
            tooltip={{
              title: 'Vị trí đặt lực a (m)',
              content: 'Khoảng cách tính từ đầu bên trái của dầm đến chỗ đặt vật nặng P. Đặt ở giữa nhịp (L/2) thường làm dầm võng nhiều nhất.',
            }}
            onChange={(a) => onChange({ ...input, a })}
          />
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onChange({ ...input, a: Number((input.L / 2).toFixed(2)) })}
              className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:text-blue-700"
            >
              <Crosshair className="h-3 w-3" />
              Giữa nhịp (L/2)
            </button>
            {input.supportType === 'cantilever' && (
              <button
                type="button"
                onClick={() => onChange({ ...input, a: input.L })}
                className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-blue-300 hover:text-blue-700"
              >
                Đầu tự do (L)
              </button>
            )}
          </div>
        </div>

        <SliderRow
          label="Tải phân bố đều q"
          unit="kN/m"
          value={input.q}
          min={0}
          max={100}
          step={0.5}
          tooltip={{
            title: 'Tải phân bố đều q (kN/m)',
            content: 'Sức nặng rải đều trên mỗi mét chiều dài của thanh dầm (giống như sức nặng của bản thân sàn nhà đè lên dầm). Biểu diễn bằng hàng mũi tên màu xanh.',
          }}
          onChange={(q) => onChange({ ...input, q })}
        />
      </section>
    </aside>
  );
};