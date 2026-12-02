import React, { useEffect, useRef, useState } from 'react';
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
import { Bot, KeyRound, Send, Sparkles, User } from 'lucide-react';

interface AiLabAssistantProps {
  input: BeamInput;
  result: BeamAnalysisResult;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  source?: 'offline' | 'gemini';
}

const QUICK_PROMPTS = [
  'Giải thích hiện tượng cơ học đang xảy ra trên dầm',
  'Mặt cắt nào đang nguy hiểm nhất và tại sao?',
  'Đề xuất cách tối ưu tiết diện/vật liệu để tăng khả năng chịu lực',
] as const;

function buildContextSummary(input: BeamInput, result: BeamAnalysisResult): string {
  const mat = MATERIAL_PRESETS[input.materialId];
  const { extremes, sectionProps, reactions } = result;
  return [
    `Sơ đồ: ${SUPPORT_LABELS[input.supportType].name}, nhịp L = ${input.L} m`,
    `Vật liệu: ${mat.name} (E = ${input.E} MPa, ${mat.limitSymbol} = ${input.sigmaLimit} MPa, ${input.isDuctile ? 'dẻo' : 'giòn'})`,
    `Tiết diện: ${input.section.type === 'rect'
      ? `Chữ nhật ${input.section.b}x${input.section.h} mm`
      : `Chữ I h=${input.section.h}, bf=${input.section.bf}, tw=${input.section.tw}, tf=${input.section.tf} mm`
    } (A=${formatNum(sectionProps.A / 100, 1)} cm², Ix=${formatNum(sectionProps.Ix / 1e4, 1)} cm⁴, Wx=${formatNum(sectionProps.Wx / 1e3, 1)} cm³)`,
    `Tải trọng: P = ${input.P} kN tại a = ${input.a} m, q = ${input.q} kN/m`,
    `Phản lực: RA = ${formatNum(reactions.RA, 2)} kN, RB = ${formatNum(reactions.RB, 2)} kN, MA = ${formatNum(reactions.MA, 2)} kN·m, MB = ${formatNum(reactions.MB, 2)} kN·m`,
    `Cực trị: |Q|max = ${formatNum(extremes.maxAbsQ, 2)} kN tại x=${formatNum(extremes.xAtMaxQ, 2)} m; |M|max = ${formatNum(extremes.maxAbsM, 2)} kN·m tại x=${formatNum(extremes.xAtMaxM, 2)} m; f_max = ${formatNum(extremes.maxDeflection, 2)} mm; σ_max = ${formatNum(extremes.maxSigma, 2)} MPa; hệ số an toàn n = ${formatSafetyFactor(extremes.minSafetyFactor)}; Py = ${formatNum(extremes.Py, 1)} kN, Pu = ${formatNum(extremes.Pu, 1)} kN`,
    `Trạng thái: ${getStatusMeta(extremes.overallStatus, input.isDuctile).label}`,
  ].join('\n');
}

function generateOfflineStructuralReply(
  rawQuestion: string,
  input: BeamInput,
  result: BeamAnalysisResult
): string {
  const q = rawQuestion.trim().toLowerCase();
  const mat = MATERIAL_PRESETS[input.materialId];
  const { extremes, sectionProps, reactions } = result;
  const statusMeta = getStatusMeta(extremes.overallStatus, input.isDuctile);
  const stressPct = input.sigmaLimit > 0 ? (extremes.maxSigma / input.sigmaLimit) * 100 : 0;
  const nText = formatSafetyFactor(extremes.minSafetyFactor);

  // 0. Chào hỏi, cảm ơn hoặc hỏi danh tính trợ lý
  if (
    /^(xin chào|chào|hello|hi|hey|alo|cảm ơn|cám ơn|thanks|thank you|ok|oke)\b/.test(q) ||
    /(bạn là ai|mày là ai|giới thiệu|làm được gì|hỗ trợ gì)/.test(q)
  ) {
    return [
      `Chào bạn! Mình là Trợ lý AI chuyên ngành Sức bền vật liệu & Cơ học kết cấu của phòng thí nghiệm ảo UTT-VSL.`,
      `Mình đang đọc trực tiếp thông số mô hình "${SUPPORT_LABELS[input.supportType].name}" (${mat.name}, L = ${formatNum(input.L, 2)} m). Bạn có thể hỏi mình bất cứ điều gì đang thấy trên màn hình, ví dụ:`,
      `• Giải thích mô hình 3D, màu sắc ứng suất và độ võng hiện tại.`,
      `• Mặt cắt nào đang nguy hiểm nhất và nguyên nhân chảy dẻo/phá hủy.`,
      `• Cách chỉnh kích thước tiết diện hoặc vật liệu để dầm an toàn hơn.`,
    ].join('\n');
  }

  // 1. Chặn các chủ đề hoàn toàn ngoài lề (đời sống, giải trí, ăn uống, thời tiết...)
  const isClearlyOffTopic =
    /(ăn gì|uống gì|cơm|phở|bún|trà sữa|thời tiết|mưa|nắng|bóng đá|tỷ số|xổ số|lô đề|người yêu|tình yêu|thất tình|viết thơ|kể chuyện|hát|nhạc|phim|game|liên quân|valorant|giá vàng|bitcoin|chứng khoán|nấu ăn|du lịch|mấy giờ|hôm nay thứ mấy)/.test(
      q
    );

  if (isClearlyOffTopic) {
    return [
      `Xin lỗi, câu hỏi "${rawQuestion.trim()}" nằm ngoài phạm vi chuyên môn của phòng thí nghiệm ảo UTT-VSL.`,
      `Mình chỉ hỗ trợ phân tích bài thí nghiệm Sức bền vật liệu & Cơ học kết cấu trên màn hình (nội lực, ứng suất, độ võng, màu sắc 3D và tối ưu tiết diện).`,
      `Bạn hãy hỏi về mô hình dầm đang hiển thị hoặc bấm nhanh các gợi ý bên dưới nhé!`,
    ].join('\n');
  }

  // 2. Giải thích màu sắc trên mô hình 3D (xanh, vàng, đỏ)
  if (/(màu đỏ|màu vàng|màu xanh|màu sắc|bản đồ màu|đổi màu)/.test(q)) {
    return [
      `• Ý nghĩa dải màu trên mô hình 3D (thang phân bố ứng suất pháp σ):`,
      `  - Màu xanh dương ở lõi giữa chiều cao dầm: Lớp trung hòa (σ = 0 MPa), nơi vật liệu không bị kéo cũng không bị nén.`,
      `  - Màu xanh lục → vàng: Vùng đang chịu ứng suất ở mức an toàn (nhỏ hơn giới hạn ${mat.limitSymbol} = ${formatNum(input.sigmaLimit, 1)} MPa).`,
      `  - Màu cam → đỏ đậm ở mép trên/dưới: Vùng tập trung ứng suất lớn nhất (hiện đạt σ_max = ${formatNum(extremes.maxSigma, 2)} MPa tại x = ${formatNum(extremes.xAtMaxM, 2)} m, tương đương ${formatNum(stressPct, 1)}% giới hạn bền).`,
      `• Trạng thái hiện tại: ${statusMeta.label} (hệ số an toàn n = ${nText}).`,
    ].join('\n');
  }

  // 3. Hướng dẫn thao tác sử dụng phòng thí nghiệm ảo
  if (/(cách dùng|hướng dẫn|sử dụng|thao tác|bấm nút|xuất báo cáo|so sánh|xoay)/.test(q)) {
    return [
      `• Cách thực hành nhanh trên phòng thí nghiệm ảo UTT-VSL:`,
      `  1) Cột bên trái: Chọn sơ đồ liên kết (Đơn giản, Công-xôn, Hai đầu ngàm), chọn vật liệu, kích thước tiết diện và kéo thanh trượt tải trọng P, q.`,
      `  2) Khung 3D ở giữa: Kéo chuột trái để xoay góc nhìn, lăn chuột để phóng to/thu nhỏ vùng ứng suất đỏ và xem 3 biểu đồ nội lực Q, M, độ võng f ngay bên dưới.`,
      `  3) Thanh công cụ phía trên: Bấm "So sánh kịch bản" để đối chiếu 2 phương án hoặc "Xuất Báo Cáo Thí Nghiệm" để in phiếu mẫu UTT.`,
    ].join('\n');
  }

  const deflectionFormula =
    input.supportType === 'simple'
      ? 'f_max ≈ PL³/48EI + 5qL⁴/384EI (khi P ở giữa nhịp)'
      : input.supportType === 'cantilever'
        ? 'f_max = Pa²(3L - a)/6EI + qL⁴/8EI'
        : 'f_max ≈ PL³/192EI + qL⁴/384EI (khi P ở giữa nhịp)';

  // 4. Mặt cắt nguy hiểm nhất & lý do
  if (/(nguy hiểm|mặt cắt|vị trí|chỗ nào|phá hủy|hỏng|gãy|nứt|chảy dẻo|tại sao|vì sao)/.test(q)) {
    const momentAtCrit =
      result.points.reduce((best, curr) =>
        Math.abs(curr.M) > Math.abs(best.M) ? curr : best
      )?.M ?? 0;
    const fiberTension =
      momentAtCrit >= 0
        ? 'M(x) > 0 nên thớ dưới chịu kéo, thớ trên chịu nén'
        : 'M(x) < 0 nên thớ trên chịu kéo, thớ dưới chịu nén';

    const cause =
      input.supportType === 'cantilever' && extremes.xAtMaxM < 0.05
        ? 'Đây là tiết diện ngàm trái, nơi cánh tay đòn của toàn bộ tải trọng đạt giá trị lớn nhất.'
        : input.supportType === 'fixed-fixed' &&
          (extremes.xAtMaxM < 0.05 || extremes.xAtMaxM > input.L - 0.05)
          ? 'Đây là tiết diện tại đầu ngàm, nơi mô-men uốn âm tập trung lớn nhất do cản trở góc xoay.'
          : 'Tại đây lực cắt Q(x) đổi dấu hoặc triệt tiêu nên |M(x)| đạt cực đại.';

    const stateComment =
      extremes.overallStatus === 'elastic'
        ? `Hiện tại kết cấu vẫn an toàn: σ_max = ${formatNum(extremes.maxSigma, 2)} MPa (${formatNum(stressPct, 1)}% giới hạn ${mat.limitSymbol} = ${formatNum(input.sigmaLimit, 1)} MPa), hệ số an toàn n = ${nText}.`
        : extremes.overallStatus === 'yielding'
          ? `Kết cấu đã bắt đầu chảy dẻo tại mặt cắt này vì σ_max = ${formatNum(extremes.maxSigma, 2)} MPa ≥ ${mat.limitSymbol} = ${formatNum(input.sigmaLimit, 1)} MPa (vùng màu đỏ trên mô hình 3D).`
          : input.isDuctile
            ? `Dầm đã đạt trạng thái phá hủy khớp dẻo (σ_max = ${formatNum(extremes.maxSigma, 2)} MPa, vượt ngưỡng chịu tải dẻo Pu = ${formatNum(extremes.Pu, 1)} kN).`
            : `Vật liệu giòn (${mat.name}) đã bị phá hủy giòn do ứng suất σ_max = ${formatNum(extremes.maxSigma, 2)} MPa vượt cường độ ${mat.limitSymbol} = ${formatNum(input.sigmaLimit, 1)} MPa.`;

    return [
      `• Mặt cắt nguy hiểm nhất nằm tại x = ${formatNum(extremes.xAtMaxM, 2)} m.`,
      `• Nguyên nhân: ${cause} Tại đây |M|_max = ${formatNum(extremes.maxAbsM, 2)} kN·m. Theo công thức Navier σ_max = |M|_max / W_x (với W_x = ${formatNum(sectionProps.Wx / 1e3, 1)} cm³), ứng suất pháp đạt cực đại ở các thớ biên cách trục trung hòa y = ±${formatNum(input.section.h / 2, 0)} mm (${fiberTension}).`,
      `• Đánh giá: ${stateComment}`,
    ].join('\n');
  }

  // 5. Đề xuất tối ưu tiết diện / vật liệu
  if (/(tối ưu|tăng|cải thiện|đề xuất|giải pháp|giảm võng|chịu lực|khắc phục|làm sao|cách nào)/.test(q)) {
    const targetSafety = 1.5;
    const targetSigma = input.sigmaLimit / targetSafety;
    const reqWxRatio = targetSigma > 0 ? extremes.maxSigma / targetSigma : 1;
    const suggestedH =
      Math.ceil((input.section.h * Math.sqrt(Math.max(1, reqWxRatio))) / 10) * 10;

    const sectionAdvice =
      input.section.type === 'rect'
        ? `1) Tối ưu tiết diện: Với mặt cắt chữ nhật (W_x = bh²/6), mô-men chống uốn tăng theo bình phương chiều cao h. Để đạt hệ số an toàn n ≥ 1,5 với tải trọng hiện tại, cần tăng h từ ${input.section.h} mm lên khoảng ${suggestedH} mm, hoặc chuyển sang thép hình chữ I để đưa vật liệu ra hai bản cánh giúp tăng mạnh I_x và W_x mà không tốn nhiều diện tích A.`
        : `1) Tối ưu tiết diện chữ I: Tăng chiều cao bản bụng h (hiện ${input.section.h} mm → gợi ý ~${suggestedH} mm) hoặc tăng bề dày/bề rộng bản cánh (bf = ${input.section.bf} mm, tf = ${input.section.tf} mm) vì phần lớn mô-men quán tính I_x tập trung ở hai cánh xa trục trung hòa.`;

    const supportAdvice =
      input.supportType === 'cantilever'
        ? '2) Cải thiện liên kết: Dầm công-xôn có mô-men và độ võng rất lớn (f ∝ L³/3EI). Nếu có thể bổ sung gối đỡ ở đầu tự do thành dầm đơn giản hoặc hai đầu ngàm, mô-men cực đại và độ võng sẽ giảm mạnh.'
        : input.supportType === 'simple'
          ? '2) Cải thiện liên kết: Chuyển từ dầm đơn giản sang liên kết ngàm hai đầu giúp phân phối lại mô-men (M_max giảm từ PL/4 xuống PL/8) và giảm độ võng tới 4–5 lần.'
          : '2) Nhịp & bố trí tải: Giảm nhịp L sẽ làm giảm độ võng theo lũy thừa bậc 3–4 (f ∝ L³ ÷ L⁴) và giảm mô-men tuyến tính theo L.';

    const materialAdvice = !input.isDuctile
      ? `3) Lựa chọn vật liệu: ${mat.name} có cường độ chịu kéo/uốn thấp (${mat.limitSymbol} = ${input.sigmaLimit} MPa) và phá hủy giòn; nên chuyển sang Thép CT3 (σ_y = 240 MPa, E = 2,1×10⁵ MPa) hoặc bổ sung cốt thép chịu kéo.`
      : `3) Lựa chọn vật liệu: Đang dùng ${mat.name} (E = ${formatNum(input.E, 0)} MPa, ${mat.limitSymbol} = ${input.sigmaLimit} MPa). Có thể chọn thép cường độ cao hơn nếu muốn nâng P_chảy (hiện P_y = ${formatNum(extremes.Py, 1)} kN).`;

    return [sectionAdvice, supportAdvice, materialAdvice].join('\n');
  }

  // 6. Độ võng / lực cắt / phản lực cụ thể
  if (/(độ võng|cong|chuyển vị|lực cắt|phản lực|biểu đồ)/.test(q)) {
    return [
      `• Phản lực gối tựa: R_A = ${formatNum(reactions.RA, 2)} kN${input.supportType !== 'simple' ? `, M_A = ${formatNum(reactions.MA, 2)} kN·m` : ''
      }${input.supportType !== 'cantilever'
        ? `; R_B = ${formatNum(reactions.RB, 2)} kN${input.supportType === 'fixed-fixed'
          ? `, M_B = ${formatNum(reactions.MB, 2)} kN·m`
          : ''
        }`
        : ''
      }.`,
      `• Lực cắt cực đại: |Q|_max = ${formatNum(extremes.maxAbsQ, 2)} kN tại x = ${formatNum(extremes.xAtMaxQ, 2)} m.`,
      `• Độ võng lớn nhất: f_max = ${formatNum(extremes.maxDeflection, 2)} mm tại x = ${formatNum(extremes.xAtMaxDeflection, 2)} m, tính theo công thức ${deflectionFormula} với độ cứng chống uốn EI = ${formatNum(input.E * sectionProps.Ix * 1e-9, 1)} kN·m².`,
    ].join('\n');
  }

  // 7. Câu hỏi chỉ trỏ tự nhiên ("cái tôi đang nhìn là cái gì", "hình này là sao"...) & giải thích tổng quan
  const isVisualOverviewAsk =
    /(đang nhìn|cái gì|cái này|là sao|bị sao|thế nào|mô hình này|hình này|thanh này|dầm này)/.test(
      q
    );

  const introLine = isVisualOverviewAsk
    ? `• Bạn đang quan sát mô hình 3D mô phỏng trực tiếp bài thí nghiệm **${SUPPORT_LABELS[input.supportType].name}** (vật liệu **${mat.name}**, nhịp L = ${formatNum(input.L, 2)} m) dưới tác dụng của tải tập trung P = ${formatNum(input.P, 1)} kN (tại a = ${formatNum(input.a, 2)} m) và tải phân bố q = ${formatNum(input.q, 1)} kN/m.`
    : `• Mô hình hiện tại: ${SUPPORT_LABELS[input.supportType].name}, vật liệu ${mat.name}, nhịp L = ${formatNum(input.L, 2)} m, tải tập trung P = ${formatNum(input.P, 1)} kN (tại a = ${formatNum(input.a, 2)} m) và tải phân bố q = ${formatNum(input.q, 1)} kN/m.`;

  return [
    introLine,
    `• Hiện tượng uốn ngang phẳng: Dưới tải trọng đứng, thanh dầm bị uốn cong xuống và phát sinh đồng thời lực cắt Q_y (|Q|_max = ${formatNum(extremes.maxAbsQ, 2)} kN) cùng mô-men uốn M_x (|M|_max = ${formatNum(extremes.maxAbsM, 2)} kN·m tại x = ${formatNum(extremes.xAtMaxM, 2)} m). Trên mặt cắt ngang, lớp trung hòa màu xanh dương ở tâm có σ = 0, ứng suất tăng dần ra hai mép đạt σ_max = ${formatNum(extremes.maxSigma, 2)} MPa.`,
    `• Độ võng & trạng thái bền: ${deflectionFormula} cho độ võng lớn nhất f_max = ${formatNum(extremes.maxDeflection, 2)} mm. Hệ số an toàn n = ${nText} → Trạng thái: ${statusMeta.label} (${formatNum(stressPct, 1)}% giới hạn ${mat.limitSymbol}).`,
  ].join('\n');
}

export const AiLabAssistant: React.FC<AiLabAssistantProps> = ({ input, result }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      source: 'offline',
      text: 'Xin chào! Mình là Trợ lý AI Sức bền vật liệu (UTT-VSL). Mình đang đọc trực tiếp thông số dầm hiện tại của bạn — hãy bấm các câu hỏi gợi ý hoặc đặt câu hỏi chuyên môn bên dưới.',
    },
  ]);
  const [question, setQuestion] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const submitQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');

    const trimmedKey = apiKey.trim();
    if (!trimmedKey) {
      const reply = generateOfflineStructuralReply(trimmed, input, result);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          source: 'offline',
          text: reply,
        },
      ]);
      return;
    }

    // Chế độ Gemini trực tuyến tùy chọn khi người dùng nhập API Key
    setIsLoading(true);
    try {
      const context = buildContextSummary(input, result);
      const systemInstruction = [
        'Bạn là trợ lý giảng dạy chuyên ngành Sức bền vật liệu & Cơ học kết cấu tại Trường ĐH Công nghệ Giao thông vận tải (UTT).',
        'QUY TẮC BẮT BUỘC:',
        '1. Chỉ trả lời các câu hỏi liên quan đến cơ học kết cấu, sức bền vật liệu, vật liệu xây dựng và mô hình thí nghiệm dầm hiện tại.',
        '2. Nếu người dùng hỏi các chủ đề ngoài chuyên môn (giải trí, nấu ăn, thời tiết, đời sống, lập trình không liên quan...), hãy từ chối lịch sự, ngắn gọn và mời họ đặt câu hỏi về bài thí nghiệm kết cấu.',
        '3. Khi trả lời chuyên môn, bám sát số liệu thực tế sau đây của bài thí nghiệm:',
        context,
      ].join('\n');

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          trimmedKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemInstruction}\n\nCâu hỏi sinh viên: ${trimmed}` }],
              },
            ],
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!aiText) {
        throw new Error('Empty response');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          source: 'gemini',
          text: aiText,
        },
      ]);
    } catch {
      const fallback = generateOfflineStructuralReply(trimmed, input, result);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          source: 'offline',
          text: `[Chuyển về bộ suy luận cơ học offline do không kết nối được Gemini API]\n${fallback}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <aside className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Trợ lý AI Kết cấu</h2>
            <p className="text-[11px] text-slate-500">
              {apiKey.trim() ? 'Chế độ Gemini API + Offline' : 'Bộ suy luận cơ học offline'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowKeyInput((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${apiKey.trim()
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          title="Nhập Gemini API Key tùy chọn"
        >
          <KeyRound className="h-3 w-3" />
          API Key
        </button>
      </div>

      {/* Optional Gemini API Key Drawer */}
      {showKeyInput && (
        <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
          <label className="mb-1 block text-[11px] font-medium text-slate-600">
            Gemini API Key (tùy chọn, để trống sẽ chạy hoàn toàn offline)
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIza..."
            className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
          />
        </div>
      )}

      {/* Live Context Pill */}
      <div className="mt-2.5 flex items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50/60 px-2.5 py-1.5 text-[11px] text-indigo-900 tabular-nums">
        <span className="inline-flex items-center gap-1 font-medium">
          <Sparkles className="h-3 w-3 text-indigo-600" />
          Đang theo dõi: σ={formatNum(result.extremes.maxSigma, 1)} MPa
        </span>
        <span className="font-semibold">
          n = {formatSafetyFactor(result.extremes.minSafetyFactor)}
        </span>
      </div>

      {/* Chat Log */}
      <div
        ref={listRef}
        className="mt-3 flex max-h-[380px] min-h-[260px] flex-1 flex-col gap-2.5 overflow-y-auto pr-1"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
                {isUser ? (
                  <>
                    <span>Sinh viên</span>
                    <User className="h-3 w-3" />
                  </>
                ) : (
                  <>
                    <Bot className="h-3 w-3 text-indigo-600" />
                    <span>
                      Trợ lý UTT-VSL {msg.source === 'gemini' ? '· Gemini' : '· Offline'}
                    </span>
                  </>
                )}
              </div>
              <div
                className={`max-w-[95%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${isUser
                  ? 'bg-blue-700 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
              >
                {msg.text}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="self-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Đang phân tích kết quả cơ học...
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
        <div className="text-[11px] font-medium text-slate-500">Câu hỏi gợi ý nhanh:</div>
        <div className="flex flex-col gap-1.5">
          {QUICK_PROMPTS.map((promptText) => (
            <button
              key={promptText}
              type="button"
              onClick={() => void submitQuestion(promptText)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-[11.5px] font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-800"
            >
              {promptText}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(question);
        }}
        className="mt-3 flex items-center gap-1.5"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Đặt câu hỏi về dầm hiện tại..."
          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={!question.trim() || isLoading}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          aria-label="Gửi câu hỏi"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </aside>
  );
};