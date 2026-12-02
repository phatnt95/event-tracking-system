import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  VACCINE_SCHEDULE_ITEMS,
  VACCINE_SCHEDULE_MILESTONES,
  addMonthsToDate,
  buildVaccineEventNote,
  extractVaccineKeyFromNote,
} from './vaccine-schedule';

describe('VACCINE_SCHEDULE_ITEMS', () => {
  it('contains all 13 items with sequential stt and unique keys', () => {
    assert.equal(VACCINE_SCHEDULE_ITEMS.length, 13);
    const keys = new Set<string>();
    VACCINE_SCHEDULE_ITEMS.forEach((item, index) => {
      assert.equal(item.stt, index + 1);
      assert.equal(item.key, `stt-${index + 1}`);
      assert.ok(VACCINE_SCHEDULE_MILESTONES.includes(item.recommendedMonths));
      keys.add(item.key);
    });
    assert.equal(keys.size, 13);
  });
});

describe('buildVaccineEventNote & extractVaccineKeyFromNote', () => {
  it('builds standardized note without extraNote and extracts key', () => {
    const item = VACCINE_SCHEDULE_ITEMS[0];
    const note = buildVaccineEventNote(item);
    assert.equal(
      note,
      '[vaccine:stt-1] Hexaxim / Infanrix Hexa | Phòng bệnh: Ho gà, Bạch hầu, Uốn ván, bại liệt, Viêm màng não mủ, Viêm phổi do HIB, Viêm gan B (6 in 1) | Nước SX: Pháp / Bỉ | Số liều: 4',
    );
    assert.equal(extractVaccineKeyFromNote(note), 'stt-1');
  });

  it('appends trimmed extraNote when provided and ignores blank extraNote', () => {
    const item = VACCINE_SCHEDULE_ITEMS[1];
    const withExtra = buildVaccineEventNote(item, '  Tiêm tại Hồng Ngọc  ');
    assert.ok(withExtra.endsWith(' | Ghi chú: Tiêm tại Hồng Ngọc'));
    assert.equal(extractVaccineKeyFromNote(withExtra), 'stt-2');

    const withBlank = buildVaccineEventNote(item, '   ');
    assert.equal(withBlank.includes('Ghi chú:'), false);
  });

  it('returns null for manual vaccine notes without tag', () => {
    assert.equal(extractVaccineKeyFromNote('Tiêm phòng cúm mùa'), null);
    assert.equal(extractVaccineKeyFromNote(''), null);
  });
});

describe('addMonthsToDate', () => {
  it('adds months accurately and clamps month-end days', () => {
    const d1 = addMonthsToDate('2026-01-31T00:00:00.000Z', 1);
    if (!d1) {
      assert.fail('Expected d1 to be a valid Date');
    }
    assert.equal(d1.getFullYear(), 2026);
    assert.equal(d1.getMonth(), 1); // February
    assert.equal(d1.getDate(), 28);

    const d2 = addMonthsToDate('2026-03-15T00:00:00.000Z', 30);
    if (!d2) {
      assert.fail('Expected d2 to be a valid Date');
    }
    assert.equal(d2.getFullYear(), 2028);
    assert.equal(d2.getMonth(), 8); // September
    assert.equal(d2.getDate(), 15);
  });

  it('returns null for invalid birthday strings', () => {
    assert.equal(addMonthsToDate('', 2), null);
    assert.equal(addMonthsToDate('not-a-date', 2), null);
  });
});
