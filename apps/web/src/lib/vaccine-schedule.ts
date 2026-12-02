export interface VaccineScheduleItem {
  stt: number;
  key: string;
  diseases: string;
  name: string;
  origin: string;
  recommendedAgeText: string;
  recommendedMonths: number;
  doses: string;
}

export const VACCINE_PACKAGE_VALIDITY_MONTHS = 30;

export const VACCINE_PACKAGE_NOTES: readonly string[] = [
  'Thời hạn sử dụng gói: 30 tháng kể từ ngày sinh của bé.',
  'Rotateq (Mỹ): Uống 3 liều, hoàn thành trước 32 tuần tuổi (khoảng 8 tháng).',
  'Rotarix (Bỉ): Uống 2 liều, hoàn thành trước 24 tuần tuổi (khoảng 6 tháng).',
  'Không dùng kết hợp Rotateq và Rotarix trong cùng một phác đồ uống.',
];

export const VACCINE_SCHEDULE_MILESTONES: readonly number[] = [2, 6, 9, 12, 24];

export const VACCINE_SCHEDULE_ITEMS: readonly VaccineScheduleItem[] = [
  {
    stt: 1,
    key: 'stt-1',
    diseases:
      'Ho gà, Bạch hầu, Uốn ván, bại liệt, Viêm màng não mủ, Viêm phổi do HIB, Viêm gan B (6 in 1)',
    name: 'Hexaxim / Infanrix Hexa',
    origin: 'Pháp / Bỉ',
    recommendedAgeText: 'Từ 2 tháng',
    recommendedMonths: 2,
    doses: '4',
  },
  {
    stt: 2,
    key: 'stt-2',
    diseases: 'Tiêu chảy do rota virus',
    name: 'Rotateq / Rotarix',
    origin: 'Mỹ / Bỉ',
    recommendedAgeText: 'Từ 2 tháng',
    recommendedMonths: 2,
    doses: '2-3',
  },
  {
    stt: 3,
    key: 'stt-3',
    diseases:
      'Hội chứng nhiễm trùng, viêm màng não, viêm phổi, nhiễm khuẩn huyết, viêm tai giữa do phế cầu',
    name: 'Prevenar 13 / Vaxneuvance / Prevenar 20',
    origin: 'Bỉ / Mỹ / Bỉ',
    recommendedAgeText: 'Từ 2 tháng',
    recommendedMonths: 2,
    doses: '4',
  },
  {
    stt: 4,
    key: 'stt-4',
    diseases: 'Cúm',
    name: 'Influvac Tetra / VaxigripTetra',
    origin: 'Hà Lan / Pháp',
    recommendedAgeText: 'Từ 6 tháng',
    recommendedMonths: 6,
    doses: '3',
  },
  {
    stt: 5,
    key: 'stt-5',
    diseases: 'Viêm màng não mô cầu A-C-Y-W135',
    name: 'MenQuadfi',
    origin: 'Mỹ',
    recommendedAgeText: 'Từ 6 tháng',
    recommendedMonths: 6,
    doses: '2',
  },
  {
    stt: 6,
    key: 'stt-6',
    diseases: 'Sởi / Sởi - Quai bị - Rubella',
    name: 'MVVAC / Priorix',
    origin: 'Việt Nam / Mỹ',
    recommendedAgeText: 'Từ 9 tháng',
    recommendedMonths: 9,
    doses: '1',
  },
  {
    stt: 7,
    key: 'stt-7',
    diseases: 'Sởi - Quai bị - Rubella',
    name: 'MMR II / Priorix',
    origin: 'Mỹ',
    recommendedAgeText: 'Từ 12 tháng',
    recommendedMonths: 12,
    doses: '1',
  },
  {
    stt: 8,
    key: 'stt-8',
    diseases: 'Viêm não Nhật Bản',
    name: 'Imojev',
    origin: 'Thái Lan',
    recommendedAgeText: 'Từ 9 tháng',
    recommendedMonths: 9,
    doses: '2',
  },
  {
    stt: 9,
    key: 'stt-9',
    diseases: 'Viêm gan A, B',
    name: 'Twinrix / Avaxim',
    origin: 'Bỉ / Pháp',
    recommendedAgeText: 'Từ 12 tháng',
    recommendedMonths: 12,
    doses: '2',
  },
  {
    stt: 10,
    key: 'stt-10',
    diseases: 'Thủy đậu',
    name: 'Varivax / Varilrix',
    origin: 'Mỹ / Bỉ',
    recommendedAgeText: 'Từ 12 tháng',
    recommendedMonths: 12,
    doses: '2',
  },
  {
    stt: 11,
    key: 'stt-11',
    diseases: 'Viêm màng não mô cầu B',
    name: 'Bexsero',
    origin: 'Ý',
    recommendedAgeText: 'Từ 2 tháng',
    recommendedMonths: 2,
    doses: '3',
  },
  {
    stt: 12,
    key: 'stt-12',
    diseases: 'Thương hàn',
    name: 'Typhim Vi',
    origin: 'Pháp',
    recommendedAgeText: 'Từ 24 tháng',
    recommendedMonths: 24,
    doses: '1',
  },
  {
    stt: 13,
    key: 'stt-13',
    diseases: 'Tả',
    name: 'mORCVAX',
    origin: 'Việt Nam',
    recommendedAgeText: 'Từ 24 tháng',
    recommendedMonths: 24,
    doses: '2',
  },
];

const VACCINE_KEY_REGEX = /\[vaccine:(stt-\d+)\]/;

export function buildVaccineEventNote(item: VaccineScheduleItem, extraNote?: string): string {
  const baseNote = `[vaccine:${item.key}] ${item.name} | Phòng bệnh: ${item.diseases} | Nước SX: ${item.origin} | Số liều: ${item.doses}`;
  const trimmedExtra = extraNote?.trim();
  return trimmedExtra ? `${baseNote} | Ghi chú: ${trimmedExtra}` : baseNote;
}

export function extractVaccineKeyFromNote(note: string): string | null {
  if (!note || typeof note !== 'string') {
    return null;
  }
  const match = note.match(VACCINE_KEY_REGEX);
  return match ? match[1] : null;
}

export function addMonthsToDate(birthdayIso: string, months: number): Date | null {
  if (!birthdayIso || typeof birthdayIso !== 'string' || !Number.isFinite(months)) {
    return null;
  }
  const base = new Date(birthdayIso);
  if (Number.isNaN(base.getTime())) {
    return null;
  }

  const targetYear = base.getFullYear();
  const targetMonth = base.getMonth() + months;
  const day = base.getDate();

  const result = new Date(base.getTime());
  result.setDate(1);
  result.setFullYear(targetYear, targetMonth, 1);
  const maxDayInMonth = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, maxDayInMonth));
  return result;
}
