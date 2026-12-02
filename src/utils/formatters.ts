import type { MaterialId, SupportType, WorkingStatus } from '../engine/structuralSolver';

export function formatNum(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '∞';
  const abs = Math.abs(value);
  if (abs === 0) return '0';
  if (abs >= 1000) {
    return value.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  }
  if (abs < 0.01) {
    return value.toExponential(2);
  }
  return value.toLocaleString('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function formatSafetyFactor(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return '∞';
  if (n > 999) return '> 999';
  return n.toLocaleString('vi-VN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export interface StatusMeta {
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
  textClass: string;
  borderClass: string;
  barClass: string;
}

export function getStatusMeta(status: WorkingStatus, isDuctile: boolean): StatusMeta {
  if (status === 'elastic') {
    return {
      label: 'Làm việc đàn hồi',
      shortLabel: 'Đàn hồi',
      description: 'Ứng suất nhỏ hơn giới hạn, kết cấu làm việc an toàn trong miền đàn hồi tuyến tính.',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-emerald-500',
      textClass: 'text-emerald-700',
      borderClass: 'border-emerald-200',
      barClass: 'bg-emerald-500',
    };
  }
  if (status === 'yielding') {
    return {
      label: 'Chảy dẻo cục bộ',
      shortLabel: 'Chảy dẻo',
      description: isDuctile
        ? 'Thớ ngoài cùng tại mặt cắt nguy hiểm đã đạt giới hạn chảy σ_y, biến dạng tăng nhanh.'
        : 'Kết cấu đang tiệm cận ngưỡng giới hạn chịu lực.',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      dotClass: 'bg-amber-500',
      textClass: 'text-amber-700',
      borderClass: 'border-amber-300',
      barClass: 'bg-amber-500',
    };
  }
  return {
    label: isDuctile ? 'Phá hủy / Khớp dẻo' : 'Phá hủy giòn',
    shortLabel: 'Phá hủy',
    description: isDuctile
      ? 'Ứng suất vượt khả năng chịu tải dẻo cực hạn, hình thành khớp dẻo và mất khả năng chịu lực.'
      : 'Ứng suất vượt cường độ chịu nén/uốn tính toán R_b, kết cấu bị phá hủy giòn.',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    dotClass: 'bg-red-600',
    textClass: 'text-red-700',
    borderClass: 'border-red-300',
    barClass: 'bg-red-600',
  };
}

export const SUPPORT_LABELS: Record<SupportType, { name: string; short: string }> = {
  simple: { name: 'Dầm đơn giản (gối cố định – gối di động)', short: 'Dầm đơn giản' },
  cantilever: { name: 'Dầm công-xôn (ngàm một đầu)', short: 'Công-xôn' },
  'fixed-fixed': { name: 'Dầm hai đầu ngàm', short: 'Hai đầu ngàm' },
};

export const MATERIAL_LABELS: Record<MaterialId, string> = {
  'steel-ct3': 'Thép CT3',
  'concrete-b25': 'Bê tông B25',
  aluminum: 'Hợp kim nhôm',
  custom: 'Tùy chỉnh',
};
