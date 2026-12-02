import React, { useState } from 'react';
import { MATERIAL_PRESETS, type BeamInput } from '../engine/structuralSolver';
import {
    BookOpen,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    FileText,
    Layers,
    Minimize2,
    Maximize2,
    Play,
    Sliders,
    Sparkles,
    Weight,
    X,
} from 'lucide-react';

interface GuidedTourModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApplyStepInput: (nextInput: BeamInput, scale?: number) => void;
    onTriggerAutoLoad: () => void;
    onSaveCurrentScenario: (customName?: string) => void;
    onOpenReport: () => void;
    savedCount: number;
}

export const GuidedTourModal: React.FC<GuidedTourModalProps> = ({
    isOpen,
    onClose,
    onApplyStepInput,
    onTriggerAutoLoad,
    onSaveCurrentScenario,
    onOpenReport,
    savedCount,
}) => {
    const [stepIndex, setStepIndex] = useState(0);
    const [isMinimized, setIsMinimized] = useState(false);
    const [feedbackText, setFeedbackText] = useState<string | null>(null);

    if (!isOpen) return null;

    const applySampleStep1 = () => {
        onApplyStepInput(
            {
                supportType: 'simple',
                L: 4,
                section: { type: 'i-beam', h: 300, bf: 150, tw: 8, tf: 12 },
                materialId: 'steel-ct3',
                E: MATERIAL_PRESETS['steel-ct3'].E,
                sigmaLimit: MATERIAL_PRESETS['steel-ct3'].sigmaLimit,
                isDuctile: true,
                P: 40,
                a: 2,
                q: 5,
            },
            50
        );
        setFeedbackText('Đã nạp mẫu: Dầm thép CT3 chữ I dài 4m, tải nhẹ (màu xanh an toàn).');
    };

    const applySampleStep2 = () => {
        onApplyStepInput(
            {
                supportType: 'simple',
                L: 4,
                section: { type: 'i-beam', h: 300, bf: 150, tw: 8, tf: 12 },
                materialId: 'steel-ct3',
                E: MATERIAL_PRESETS['steel-ct3'].E,
                sigmaLimit: MATERIAL_PRESETS['steel-ct3'].sigmaLimit,
                isDuctile: true,
                P: 175,
                a: 2,
                q: 15,
            },
            130
        );
        setFeedbackText(
            'Đã treo tải P = 175 kN tại giữa nhịp và phóng đại 130× để thấy rõ dầm võng xuống!'
        );
    };

    const applySampleStep3 = () => {
        onTriggerAutoLoad();
        setFeedbackText(
            'Đang chạy gia tải tự động! Hãy nhìn dầm 3D đổi màu từ Xanh → Vàng → Đỏ và biểu đồ P–Δ vẽ nối tiếp.'
        );
    };

    const applySampleStep4Compare = () => {
        if (savedCount === 0) {
            onSaveCurrentScenario('Mẫu 1: Dầm thép CT3');
        }
        onApplyStepInput(
            {
                supportType: 'simple',
                L: 4,
                section: { type: 'rect', b: 220, h: 350 },
                materialId: 'concrete-b25',
                E: MATERIAL_PRESETS['concrete-b25'].E,
                sigmaLimit: MATERIAL_PRESETS['concrete-b25'].sigmaLimit,
                isDuctile: false,
                P: 35,
                a: 2,
                q: 10,
            },
            90
        );
        setFeedbackText(
            'Đã lưu kịch bản Thép và chuyển sang Bê tông B25! Xem 2 đường so sánh ở biểu đồ góc dưới bên phải.'
        );
    };

    const steps = [
        {
            badge: 'Bước 1 / 4 · Thiết lập thanh dầm',
            title: 'Chọn hình dáng & chất liệu thanh dầm',
            icon: Sliders,
            whereToLook:
                'Cột bên trái màn hình (Mục 1, 2 và 3: Sơ đồ liên kết, Hình học mặt cắt, Vật liệu).',
            functionExplain:
                'Giúp bạn chọn thanh dầm được kê như thế nào (kê 2 đầu, ngàm 1 đầu như ban công, hay ngàm chặt 2 đầu), làm bằng chất liệu gì (Thép, Bê tông, Nhôm) và kích thước to hay nhỏ. Thanh càng cao và làm bằng thép thì càng cứng, khó bị cong.',
            actionLabel: 'Thử mẫu Bước 1: Dầm thép CT3 chữ I (4m)',
            onAction: applySampleStep1,
        },
        {
            badge: 'Bước 2 / 4 · Đặt vật nặng & Phóng đại',
            title: 'Đặt lực đè lên dầm & Phóng to độ võng',
            icon: Weight,
            whereToLook:
                'Mục 4 (Tải trọng tác dụng) ở cột trái và thanh trượt "Hệ số phóng đại biến dạng" ngay dưới khung 3D.',
            functionExplain:
                'Tải tập trung P giống như treo 1 vật nặng tại một điểm (treo ở giữa nhịp L/2 làm dầm võng mạnh nhất). Tải phân bố q giống như rải đều gạch dọc suốt thanh dầm. Ngoài đời dầm thép chỉ võng vài milimét nên thanh phóng đại giúp phóng to độ cong để mắt thường nhìn rõ.',
            actionLabel: 'Thử mẫu Bước 2: Treo 175 kN giữa nhịp + Phóng đại 130×',
            onAction: applySampleStep2,
        },
        {
            badge: 'Bước 3 / 4 · Thí nghiệm phá hủy & Biểu đồ',
            title: 'Tăng tải đến khi dầm hỏng & Đọc màu sắc',
            icon: Play,
            whereToLook:
                'Nút xanh "Chạy gia tải tự động" dưới khung 3D và 3 biểu đồ phân tích ở phía dưới.',
            functionExplain:
                'Hệ thống sẽ tự động tăng dần lực nặng P từ 0 cho đến khi thanh dầm quá tải. Trên mô hình 3D: Xanh dương/lá = An toàn, Vàng = Sắp quá tải, Đỏ rực = Bị chảy dẻo hoặc gãy. Đỉnh cao nhất trên biểu đồ Mô-men uốn M_x chính là vị trí yếu nhất trên thanh dầm.',
            actionLabel: 'Chạy thử gia tải tự động ngay',
            onAction: applySampleStep3,
        },
        {
            badge: 'Bước 4 / 4 · So sánh & Xuất phiếu báo cáo',
            title: 'So sánh các vật liệu & In phiếu thí nghiệm',
            icon: Layers,
            whereToLook:
                'Thanh "Công cụ So sánh Kịch bản", khung "Trợ lý AI" bên phải và nút xanh "Xuất Báo Cáo" ở góc trên.',
            functionExplain:
                'Bạn có thể lưu lại kết quả hiện tại rồi đổi sang vật liệu khác (như Bê tông) để xem đường cong chịu lực khác nhau thế nào, bấm hỏi Trợ lý AI giải thích hiện tượng, và xuất Phiếu báo cáo chuẩn phông chữ Times New Roman để nộp bài.',
            actionLabel: 'Thử mẫu Bước 4: Lưu dầm thép & Đổi sang Bê tông',
            onAction: applySampleStep4Compare,
        },
    ];

    const currentStep = steps[stepIndex];
    const StepIcon = currentStep.icon;

    const goStep = (nextIdx: number) => {
        setStepIndex(nextIdx);
        setFeedbackText(null);
    };

    if (isMinimized) {
        return (
            <div className="no-print fixed right-4 bottom-4 z-40">
                <button
                    type="button"
                    onClick={() => setIsMinimized(false)}
                    className="inline-flex items-center gap-2 rounded-full border border-blue-300 bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-blue-800"
                >
                    <BookOpen className="h-4 w-4" />
                    <span>Mở hướng dẫn thao tác mẫu ({stepIndex + 1}/4)</span>
                    <Maximize2 className="h-3.5 w-3.5 opacity-80" />
                </button>
            </div>
        );
    }

    return (
        <div
            role="region"
            aria-label="Hướng dẫn thao tác mẫu từng bước"
            className="no-print fixed right-4 bottom-4 z-40 w-[calc(100vw-2rem)] max-w-md overflow-hidden rounded-2xl border border-blue-200 bg-white/98 shadow-2xl backdrop-blur-xs"
        >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-blue-700 to-indigo-700 px-4 py-2.5 text-white">
                <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 shrink-0" />
                    <span className="text-xs font-bold tracking-wide">
                        HƯỚNG DẪN THAO TÁC MẪU (CHO NGƯỜI MỚI)
                    </span>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={() => setIsMinimized(true)}
                        className="rounded p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
                        title="Thu gọn bảng hướng dẫn"
                    >
                        <Minimize2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
                        title="Đóng hướng dẫn"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>
            </div>

            {/* Step Progress Dots */}
            <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2">
                {steps.map((s, idx) => (
                    <button
                        key={s.badge}
                        type="button"
                        onClick={() => goStep(idx)}
                        className={`h-1.5 flex-1 rounded-full transition ${idx === stepIndex
                            ? 'bg-blue-700'
                            : idx < stepIndex
                                ? 'bg-blue-300'
                                : 'bg-slate-200'
                            }`}
                        aria-label={`Chuyển đến bước ${idx + 1}`}
                    />
                ))}
            </div>

            {/* Step Content */}
            <div className="space-y-3 p-4 text-xs">
                <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                        <StepIcon className="h-4 w-4" />
                    </div>
                    <div>
                        <div className="text-[11px] font-semibold text-blue-700">{currentStep.badge}</div>
                        <h3 className="text-sm font-bold text-slate-900">{currentStep.title}</h3>
                    </div>
                </div>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 leading-relaxed text-slate-700">
                    <div>
                        <span className="font-semibold text-slate-900">1. Thao tác ở đâu: </span>
                        {currentStep.whereToLook}
                    </div>
                    <div>
                        <span className="font-semibold text-slate-900">2. Chức năng dùng để làm gì: </span>
                        {currentStep.functionExplain}
                    </div>
                </div>

                {/* Interactive Sample Action Button */}
                <div className="space-y-2">
                    <button
                        type="button"
                        onClick={currentStep.onAction}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-800"
                    >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{currentStep.actionLabel}</span>
                    </button>

                    {stepIndex === 3 && (
                        <button
                            type="button"
                            onClick={onOpenReport}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                        >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Xem thử Phiếu Báo Cáo Thí Nghiệm UTT</span>
                        </button>
                    )}

                    {feedbackText && (
                        <div className="flex items-start gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-2 text-[11.5px] font-medium text-emerald-900">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span>{feedbackText}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer Navigation */}
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2.5">
                <button
                    type="button"
                    onClick={() => goStep(Math.max(0, stepIndex - 1))}
                    disabled={stepIndex === 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Bước trước
                </button>

                <span className="text-[11px] text-slate-500">
                    Mẹo: Di chuột vào dấu <strong>(?)</strong> để xem giải thích
                </span>

                {stepIndex < steps.length - 1 ? (
                    <button
                        type="button"
                        onClick={() => goStep(stepIndex + 1)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                    >
                        Tiếp theo
                        <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                    >
                        Hoàn tất
                    </button>
                )}
            </div>
        </div>
    );
};