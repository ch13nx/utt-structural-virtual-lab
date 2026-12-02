import React, { useState } from 'react';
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
import { Printer, X } from 'lucide-react';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  input: BeamInput;
  result: BeamAnalysisResult;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  onClose,
  input,
  result,
}) => {
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [studentId, setStudentId] = useState('');

  if (!isOpen) return null;

  const { sectionProps, reactions, extremes } = result;
  const material = MATERIAL_PRESETS[input.materialId];
  const statusMeta = getStatusMeta(extremes.overallStatus, input.isDuctile);
  const isSafe = extremes.maxSigma <= input.sigmaLimit + 1e-6;
  const todayStr = new Date().toLocaleDateString('vi-VN');
  const deflectionRatio =
    extremes.maxDeflection > 1e-6 ? Math.round((input.L * 1000) / extremes.maxDeflection) : null;

  return (
    <div
      id="utt-report-modal-root"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Phiếu báo cáo thí nghiệm ảo UTT"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        {/* Thanh công cụ modal (ẩn khi in) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Xem trước Phiếu Báo Cáo Thí Nghiệm (Chuẩn A4 · Times New Roman)
            </h3>
            <p className="text-xs text-slate-500">
              Có thể điền thông tin sinh viên trực tiếp trên phiếu trước khi In / Lưu PDF
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-800"
            >
              <Printer className="h-3.5 w-3.5" />
              In / Lưu PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <X className="h-3.5 w-3.5" />
              Đóng
            </button>
          </div>
        </div>

        {/* Nội dung Phiếu Báo Cáo - Bắt buộc dùng Times New Roman */}
        <div className="overflow-y-auto bg-slate-200/70 p-4 sm:p-6 print:bg-white print:p-0">
          <article
            id="utt-printable-report"
            style={{ fontFamily: '"Times New Roman", Times, serif' }}
            className="mx-auto max-w-[210mm] bg-white p-8 text-[14px] leading-relaxed text-black shadow-md print:max-w-none print:p-0 print:shadow-none"
          >
            {/* Quốc hiệu & Tên trường */}
            <div className="grid grid-cols-2 gap-4 border-b-2 border-black pb-3 text-center">
              <div>
                <div className="text-[12px] font-bold uppercase">
                  BỘ GIAO THÔNG VẬN TẢI
                </div>
                <div className="text-[13px] font-bold uppercase">
                  TRƯỜNG ĐẠI HỌC CÔNG NGHỆ GTVT
                </div>
                <div className="mt-0.5 text-[12px] italic">
                  Phòng Thí Nghiệm Ảo Kết Cấu (UTT-VSL)
                </div>
              </div>
              <div>
                <div className="text-[12px] font-bold uppercase">
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                </div>
                <div className="text-[13px] font-bold">
                  Độc lập – Tự do – Hạnh phúc
                </div>
                <div className="mt-0.5 text-[12px] italic">
                  Hà Nội, ngày {todayStr}
                </div>
              </div>
            </div>

            {/* Tiêu đề phiếu */}
            <div className="my-5 text-center">
              <h1 className="text-[18px] font-bold uppercase tracking-wide">
                PHIẾU BÁO CÁO KẾT QUẢ THÍ NGHIỆM ẢO
              </h1>
              <div className="mt-1 text-[14px] font-bold">
                BÀI THÍ NGHIỆM: KHẢO SÁT DẦM CHỊU UỐN NGANG PHẲNG
              </div>
              <div className="text-[13px] italic">
                (Học phần: Sức bền vật liệu &amp; Cơ học kết cấu)
              </div>
            </div>

            {/* Thông tin sinh viên */}
            <div className="mb-4 grid grid-cols-1 gap-2 rounded border border-black/40 p-3 text-[13.5px] sm:grid-cols-3">
              <label className="flex items-baseline gap-1.5">
                <span className="font-bold whitespace-nowrap">Họ tên SV:</span>
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="........................................"
                  className="w-full border-b border-dotted border-black/50 bg-transparent px-1 focus:outline-none print:border-none"
                />
              </label>
              <label className="flex items-baseline gap-1.5">
                <span className="font-bold whitespace-nowrap">Lớp:</span>
                <input
                  type="text"
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                  placeholder="............................"
                  className="w-full border-b border-dotted border-black/50 bg-transparent px-1 focus:outline-none print:border-none"
                />
              </label>
              <label className="flex items-baseline gap-1.5">
                <span className="font-bold whitespace-nowrap">Mã SV:</span>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="............................"
                  className="w-full border-b border-dotted border-black/50 bg-transparent px-1 focus:outline-none print:border-none"
                />
              </label>
            </div>

            {/* I. Thông số đầu vào */}
            <section className="mb-4">
              <h2 className="mb-2 text-[14.5px] font-bold uppercase">
                I. Thông số mô hình thí nghiệm
              </h2>
              <table className="w-full border-collapse border border-black text-[13.5px]">
                <tbody>
                  <tr>
                    <td className="w-1/3 border border-black px-2.5 py-1.5 font-bold">
                      Sơ đồ liên kết &amp; Nhịp dầm
                    </td>
                    <td className="border border-black px-2.5 py-1.5">
                      {SUPPORT_LABELS[input.supportType].name}; Chiều dài nhịp L ={' '}
                      {formatNum(input.L, 2)} m
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2.5 py-1.5 font-bold">
                      Vật liệu kết cấu
                    </td>
                    <td className="border border-black px-2.5 py-1.5">
                      {material.name} ({input.isDuctile ? 'Vật liệu dẻo' : 'Vật liệu giòn'}); Mô-đun
                      đàn hồi E = {formatNum(input.E, 0)} MPa; Giới hạn bền/chảy{' '}
                      {material.limitSymbol} = {formatNum(input.sigmaLimit, 1)} MPa
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2.5 py-1.5 font-bold">
                      Kích thước tiết diện
                    </td>
                    <td className="border border-black px-2.5 py-1.5">
                      {input.section.type === 'rect'
                        ? `Hình chữ nhật: b = ${input.section.b} mm, h = ${input.section.h} mm`
                        : `Thép hình chữ I: h = ${input.section.h} mm, bf = ${input.section.bf} mm, tw = ${input.section.tw} mm, tf = ${input.section.tf} mm`}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2.5 py-1.5 font-bold">
                      Đặc trưng hình học mặt cắt
                    </td>
                    <td className="border border-black px-2.5 py-1.5">
                      Diện tích A = {formatNum(sectionProps.A / 100, 2)} cm²; Mô-men quán tính I_x ={' '}
                      {formatNum(sectionProps.Ix / 1e4, 2)} cm⁴; Mô-men chống uốn W_x ={' '}
                      {formatNum(sectionProps.Wx / 1e3, 2)} cm³
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2.5 py-1.5 font-bold">
                      Tải trọng tác dụng
                    </td>
                    <td className="border border-black px-2.5 py-1.5">
                      Tải tập trung P = {formatNum(input.P, 2)} kN (tại x = a ={' '}
                      {formatNum(input.a, 2)} m); Tải phân bố đều q = {formatNum(input.q, 2)} kN/m
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* II. Bảng giá trị cực trị và phản lực */}
            <section className="mb-4">
              <h2 className="mb-2 text-[14.5px] font-bold uppercase">
                II. Kết quả phân tích nội lực, ứng suất và chuyển vị
              </h2>
              <table className="w-full border-collapse border border-black text-[13.5px]">
                <thead>
                  <tr className="bg-slate-100 print:bg-gray-100">
                    <th className="border border-black px-2.5 py-1.5 text-left font-bold">
                      Đại lượng cơ học
                    </th>
                    <th className="border border-black px-2.5 py-1.5 text-left font-bold">
                      Ký hiệu / Công thức
                    </th>
                    <th className="border border-black px-2.5 py-1.5 text-right font-bold">
                      Giá trị tính toán
                    </th>
                    <th className="border border-black px-2.5 py-1.5 text-left font-bold">
                      Ghi chú / Vị trí
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2.5 py-1">Phản lực tại gối A</td>
                    <td className="border border-black px-2.5 py-1">R_A / M_A</td>
                    <td className="border border-black px-2.5 py-1 text-right font-bold">
                      {formatNum(reactions.RA, 2)} kN
                      {input.supportType !== 'simple'
                        ? ` ; ${formatNum(reactions.MA, 2)} kN·m`
                        : ''}
                    </td>
                    <td className="border border-black px-2.5 py-1">Tại x = 0 m</td>
                  </tr>
                  {input.supportType !== 'cantilever' && (
                    <tr>
                      <td className="border border-black px-2.5 py-1">Phản lực tại gối B</td>
                      <td className="border border-black px-2.5 py-1">R_B / M_B</td>
                      <td className="border border-black px-2.5 py-1 text-right font-bold">
                        {formatNum(reactions.RB, 2)} kN
                        {input.supportType === 'fixed-fixed'
                          ? ` ; ${formatNum(reactions.MB, 2)} kN·m`
                          : ''}
                      </td>
                      <td className="border border-black px-2.5 py-1">
                        Tại x = {formatNum(input.L, 2)} m
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="border border-black px-2.5 py-1">Lực cắt cực đại</td>
                    <td className="border border-black px-2.5 py-1">|Q|_max</td>
                    <td className="border border-black px-2.5 py-1 text-right font-bold">
                      {formatNum(extremes.maxAbsQ, 2)} kN
                    </td>
                    <td className="border border-black px-2.5 py-1">
                      Tại x = {formatNum(extremes.xAtMaxQ, 2)} m
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2.5 py-1">Mô-men uốn cực đại</td>
                    <td className="border border-black px-2.5 py-1">|M|_max</td>
                    <td className="border border-black px-2.5 py-1 text-right font-bold">
                      {formatNum(extremes.maxAbsM, 2)} kN·m
                    </td>
                    <td className="border border-black px-2.5 py-1">
                      Mặt cắt nguy hiểm x = {formatNum(extremes.xAtMaxM, 2)} m
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2.5 py-1">Độ võng lớn nhất</td>
                    <td className="border border-black px-2.5 py-1">f_max = max|y(x)|</td>
                    <td className="border border-black px-2.5 py-1 text-right font-bold">
                      {formatNum(extremes.maxDeflection, 2)} mm
                    </td>
                    <td className="border border-black px-2.5 py-1">
                      {deflectionRatio
                        ? `Tại x = ${formatNum(extremes.xAtMaxDeflection, 2)} m (~ L/${deflectionRatio})`
                        : 'Không biến dạng'}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2.5 py-1">Ứng suất pháp cực đại</td>
                    <td className="border border-black px-2.5 py-1">σ_max = |M|_max / W_x</td>
                    <td className="border border-black px-2.5 py-1 text-right font-bold">
                      {formatNum(extremes.maxSigma, 2)} MPa
                    </td>
                    <td className="border border-black px-2.5 py-1">
                      Giới hạn {material.limitSymbol} = {formatNum(input.sigmaLimit, 1)} MPa
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2.5 py-1">Hệ số an toàn bền</td>
                    <td className="border border-black px-2.5 py-1">
                      n = {material.limitSymbol} / σ_max
                    </td>
                    <td className="border border-black px-2.5 py-1 text-right font-bold">
                      {formatSafetyFactor(extremes.minSafetyFactor)}
                    </td>
                    <td className="border border-black px-2.5 py-1">
                      P_chảy = {formatNum(extremes.Py, 1)} kN ; P_phá hủy ={' '}
                      {formatNum(extremes.Pu, 1)} kN
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* III. Kết luận tự động */}
            <section className="mb-6 rounded border border-black p-3.5">
              <h2 className="mb-1.5 text-[14.5px] font-bold uppercase">
                III. Nhận xét &amp; Kết luận kiểm tra bền
              </h2>
              <p className="text-[13.5px]">
                <strong>Trạng thái làm việc của kết cấu:</strong> {statusMeta.label}.
              </p>
              <p className="mt-1 text-[13.5px]">
                <strong>Kết luận điều kiện bền:</strong>{' '}
                {isSafe ? (
                  <span className="font-bold">
                    ĐẠT ĐIỀU KIỆN BỀN — Ứng suất lớn nhất σ_max = {formatNum(extremes.maxSigma, 2)}{' '}
                    MPa ≤ {material.limitSymbol} = {formatNum(input.sigmaLimit, 1)} MPa (hệ số an
                    toàn n = {formatSafetyFactor(extremes.minSafetyFactor)}).
                  </span>
                ) : (
                  <span className="font-bold">
                    KHÔNG ĐẠT ĐIỀU KIỆN BỀN — Ứng suất lớn nhất σ_max ={' '}
                    {formatNum(extremes.maxSigma, 2)} MPa vượt giới hạn {material.limitSymbol} ={' '}
                    {formatNum(input.sigmaLimit, 1)} MPa (hệ số an toàn n ={' '}
                    {formatSafetyFactor(extremes.minSafetyFactor)} &lt; 1,0).
                  </span>
                )}
              </p>
              <p className="mt-1 text-[13px] italic">
                Khuyến nghị kỹ thuật: Vị trí mặt cắt nguy hiểm nằm tại x ={' '}
                {formatNum(extremes.xAtMaxM, 2)} m; để tăng độ cứng và khả năng chịu uốn, có thể
                tăng chiều cao tiết diện h, chuyển sang tiết diện chữ I hoặc tăng cường liên kết ngàm.
              </p>
            </section>

            {/* Chữ ký */}
            <div className="grid grid-cols-2 gap-6 pt-2 text-center text-[13.5px]">
              <div>
                <div className="font-bold">GIẢNG VIÊN HƯỚNG DẪN</div>
                <div className="text-[12px] italic">(Ký và ghi rõ họ tên)</div>
                <div className="h-16" />
              </div>
              <div>
                <div className="font-bold">SINH VIÊN THỰC HIỆN</div>
                <div className="text-[12px] italic">(Ký và ghi rõ họ tên)</div>
                <div className="h-16" />
                {studentName && <div className="font-bold">{studentName}</div>}
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
};
