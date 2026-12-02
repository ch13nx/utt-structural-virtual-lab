import { useEffect, useMemo, useRef, useState } from 'react';
import {
  MATERIAL_PRESETS,
  solveBeamBending,
  type BeamInput,
  type LoadDeflectionPoint,
} from './engine/structuralSolver';
import { ControlPanel, EXPERIMENT_PRESETS } from './components/ControlPanel';
import { CenterViewport, type AutoLoadState } from './components/CenterViewport';
import { AnalysisCharts } from './components/AnalysisCharts';
import { ScenarioComparisonBar } from './components/ScenarioComparisonBar';
import { ReportModal } from './components/ReportModal';
import { AiLabAssistant } from './components/AiLabAssistant';
import { GuidedTourModal } from './components/GuidedTourModal';
import {
  MAX_SAVED_SCENARIOS,
  SCENARIO_COLORS,
  type SavedScenario,
} from './types/lab';
import { BookOpen, FileText, FlaskConical } from 'lucide-react';

const DEFAULT_INPUT: BeamInput = EXPERIMENT_PRESETS[0].input;
const TOUR_STORAGE_KEY = 'utt_vsl_guided_tour_seen_v1';

export function App() {
  const [input, setInput] = useState<BeamInput>(DEFAULT_INPUT);
  const [deformationScale, setDeformationScale] = useState<number>(50);
  const [autoLoadState, setAutoLoadState] = useState<AutoLoadState>('idle');
  const [recordedCurve, setRecordedCurve] = useState<LoadDeflectionPoint[] | null>(null);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(TOUR_STORAGE_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const handleCloseGuide = () => {
    setIsGuideOpen(false);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } catch {
      // ignore storage error
    }
  };

  const scenarioCounterRef = useRef<number>(1);
  const result = useMemo(() => solveBeamBending(input), [input]);

  const maxPLimit = useMemo(() => {
    const pu = result.extremes.Pu;
    const refP = Number.isFinite(pu) && pu > 0 ? pu * 1.25 : 600;
    return Math.max(600, Math.ceil(refP / 50) * 50);
  }, [result.extremes.Pu]);

  const inputRef = useRef(input);
  inputRef.current = input;

  const autoTargetPRef = useRef<number>(400);
  const currentAutoPRef = useRef<number>(0);

  const handleManualInputChange = (next: BeamInput) => {
    if (autoLoadState !== 'idle' || recordedCurve !== null) {
      setAutoLoadState('idle');
      setRecordedCurve(null);
    }
    setInput(next);
  };

  const handleApplyTourSample = (nextInput: BeamInput, scale?: number) => {
    setAutoLoadState('idle');
    setRecordedCurve(null);
    if (typeof scale === 'number') {
      setDeformationScale(scale);
    }
    setInput(nextInput);
  };

  const handleReset = () => {
    setAutoLoadState('idle');
    setRecordedCurve(null);
    setDeformationScale(50);
    setInput(DEFAULT_INPUT);
  };

  const handleSaveScenario = (customName?: string) => {
    if (savedScenarios.length >= MAX_SAVED_SCENARIOS) return;
    const num = scenarioCounterRef.current++;
    const matName = MATERIAL_PRESETS[input.materialId].name;
    const secName = input.section.type === 'rect' ? 'Chữ nhật' : 'Chữ I';
    const name = customName || `Kịch bản ${num}: ${matName} - ${secName}`;

    const usedColors = new Set(savedScenarios.map((s) => s.color));
    const color =
      SCENARIO_COLORS.find((c) => !usedColors.has(c)) ??
      SCENARIO_COLORS[savedScenarios.length % SCENARIO_COLORS.length];

    const newScenario: SavedScenario = {
      id: `sc-${Date.now()}-${num}`,
      name,
      color,
      input: {
        ...input,
        section: { ...input.section },
      },
      result,
    };
    setSavedScenarios((prev) => [...prev, newScenario]);
  };

  const handleSelectScenario = (scenario: SavedScenario) => {
    setAutoLoadState('idle');
    setRecordedCurve(null);
    setInput({
      ...scenario.input,
      section: { ...scenario.input.section },
    });
  };

  const handleDeleteScenario = (id: string) => {
    setSavedScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  const handleToggleAutoLoad = () => {
    if (autoLoadState === 'running') {
      setAutoLoadState('paused');
      return;
    }

    if (autoLoadState === 'paused') {
      setAutoLoadState('running');
      return;
    }

    let workingInput = { ...input };
    let workingResult = result;

    if (!Number.isFinite(workingResult.extremes.Pu)) {
      const safeA =
        workingInput.supportType === 'cantilever'
          ? workingInput.L
          : Number((workingInput.L / 2).toFixed(2));
      workingInput = { ...workingInput, a: safeA };
      workingResult = solveBeamBending(workingInput);
    }

    const pu = workingResult.extremes.Pu;
    const targetP =
      Number.isFinite(pu) && pu > 0 ? Number((pu * 1.04).toFixed(2)) : Math.max(input.P, 100);

    autoTargetPRef.current = targetP;
    currentAutoPRef.current = 0;

    const zeroInput: BeamInput = { ...workingInput, P: 0 };
    const zeroResult = solveBeamBending(zeroInput);

    setInput(zeroInput);
    setRecordedCurve([
      {
        P: 0,
        delta: zeroResult.extremes.maxDeflection,
        status: zeroResult.extremes.overallStatus,
      },
    ]);
    setAutoLoadState('running');
  };

  const handleStartAutoLoadFromTour = () => {
    if (autoLoadState === 'running') return;
    let workingInput = { ...input };
    let workingResult = result;
    if (!Number.isFinite(workingResult.extremes.Pu)) {
      const safeA =
        workingInput.supportType === 'cantilever'
          ? workingInput.L
          : Number((workingInput.L / 2).toFixed(2));
      workingInput = { ...workingInput, a: safeA };
      workingResult = solveBeamBending(workingInput);
    }
    const pu = workingResult.extremes.Pu;
    const targetP =
      Number.isFinite(pu) && pu > 0 ? Number((pu * 1.04).toFixed(2)) : Math.max(input.P, 100);

    autoTargetPRef.current = targetP;
    currentAutoPRef.current = 0;

    const zeroInput: BeamInput = { ...workingInput, P: 0 };
    const zeroResult = solveBeamBending(zeroInput);

    setInput(zeroInput);
    setRecordedCurve([
      {
        P: 0,
        delta: zeroResult.extremes.maxDeflection,
        status: zeroResult.extremes.overallStatus,
      },
    ]);
    setAutoLoadState('running');
  };

  useEffect(() => {
    if (autoLoadState !== 'running') return;

    let rafId = 0;
    let lastTime = performance.now();
    const totalDurationMs = 4500;

    const step = (now: number) => {
      const dt = Math.min(60, Math.max(8, now - lastTime));
      lastTime = now;

      const targetP = autoTargetPRef.current;
      const increment = (targetP / totalDurationMs) * dt;
      const nextP = Math.min(targetP, currentAutoPRef.current + increment);
      currentAutoPRef.current = nextP;

      const nextInput: BeamInput = {
        ...inputRef.current,
        P: Number(nextP.toFixed(2)),
      };
      const stepRes = solveBeamBending(nextInput);

      setInput(nextInput);
      setRecordedCurve((prev) => {
        const list = prev ?? [];
        const newPt: LoadDeflectionPoint = {
          P: nextInput.P,
          delta: stepRes.extremes.maxDeflection,
          status: stepRes.extremes.overallStatus,
        };
        const last = list[list.length - 1];
        if (last && Math.abs(last.P - newPt.P) < 1e-4) {
          return list;
        }
        return [...list, newPt];
      });

      if (nextP >= targetP) {
        setAutoLoadState('completed');
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [autoLoadState]);

  return (
    <div className="min-h-screen bg-slate-100/80 text-slate-900">
      {/* Main Interactive Workspace (hidden when printing report) */}
      <div className="no-print">
        {/* Header phòng thí nghiệm ảo */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white shadow-xs">
                <FlaskConical className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-slate-900">
                    UTT Structural Virtual Lab (UTT-VSL)
                  </h1>
                  <span className="rounded-md border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                    Mô phỏng 3D · AI
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Phòng thí nghiệm ảo kết cấu · Trường Đại học Công nghệ Giao thông vận tải
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsGuideOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition hover:bg-blue-100"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Hướng dẫn thao tác mẫu
              </button>
              <span className="hidden rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 xl:inline-block">
                Bài toán: Dầm chịu uốn ngang phẳng
              </span>
              <button
                type="button"
                onClick={() => setIsReportOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800"
              >
                <FileText className="h-3.5 w-3.5" />
                Xuất Báo Cáo Thí Nghiệm
              </button>
            </div>
          </div>
        </header>

        {/* Main 3-Column Dashboard */}
        <main className="mx-auto max-w-[1800px] p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
            {/* Cột trái: Bảng điều khiển thông số */}
            <div className="w-full shrink-0 lg:w-[300px] xl:w-[320px]">
              <ControlPanel
                input={input}
                sectionProps={result.sectionProps}
                maxPLimit={maxPLimit}
                onChange={handleManualInputChange}
                onReset={handleReset}
              />
            </div>

            {/* Cột trung tâm: Viewport 3D + So sánh kịch bản + Biểu đồ Recharts */}
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <CenterViewport
                input={input}
                result={result}
                deformationScale={deformationScale}
                onDeformationScaleChange={setDeformationScale}
                autoLoadState={autoLoadState}
                onToggleAutoLoad={handleToggleAutoLoad}
              />

              <ScenarioComparisonBar
                scenarios={savedScenarios}
                onSaveScenario={handleSaveScenario}
                onSelectScenario={handleSelectScenario}
                onDeleteScenario={handleDeleteScenario}
              />

              <AnalysisCharts
                input={input}
                result={result}
                recordedCurve={recordedCurve}
                isAutoLoading={autoLoadState === 'running'}
                savedScenarios={savedScenarios}
              />

              <footer className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[11px] text-slate-500">
                <span>
                  Mô hình giải tích Euler–Bernoulli &amp; Trực quan hóa 3D Three.js · Chia{' '}
                  {result.points.length} điểm dọc nhịp L
                </span>
                <span>UTT-VSL · Sức bền vật liệu &amp; Cơ học kết cấu</span>
              </footer>
            </div>

            {/* Cột phải: Trợ lý AI Chuyên ngành Kết cấu */}
            <div className="w-full shrink-0 lg:w-[310px] xl:w-[340px] lg:sticky lg:top-[68px]">
              <AiLabAssistant input={input} result={result} />
            </div>
          </div>
        </main>
      </div>

      {/* Bảng hướng dẫn thao tác mẫu cho người mới */}
      <GuidedTourModal
        isOpen={isGuideOpen}
        onClose={handleCloseGuide}
        onApplyStepInput={handleApplyTourSample}
        onTriggerAutoLoad={handleStartAutoLoadFromTour}
        onSaveCurrentScenario={handleSaveScenario}
        onOpenReport={() => setIsReportOpen(true)}
        savedCount={savedScenarios.length}
      />

      {/* Modal Phiếu Báo Cáo Thí Nghiệm UTT */}
      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        input={input}
        result={result}
      />
    </div>
  );
}

export default App;