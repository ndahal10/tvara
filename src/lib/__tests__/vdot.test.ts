import { describe, it, expect } from 'vitest';
import {
  computeVDOT,
  predictRaceTime,
  computeTrainingZones,
  applyFeelingAdjustment,
  findBestReferenceRun,
  estimateVDOTFromProfile,
  formatRaceTime,
  formatPacePerMile,
} from '../vdot';

describe('computeVDOT', () => {
  it('produces ~49.8 for a 20-minute 5K', () => {
    const vdot = computeVDOT(3.107, 20);
    expect(vdot).toBeCloseTo(49.8, 0);
  });

  it('produces higher VDOT for faster pace at same distance', () => {
    const fast = computeVDOT(3.107, 18);
    const slow = computeVDOT(3.107, 22);
    expect(fast).toBeGreaterThan(slow);
  });

  it('produces higher VDOT for longer distance at same pace', () => {
    const halfMarathon = computeVDOT(13.1, 90);
    const fiveK = computeVDOT(3.107, 90 * (3.107 / 13.1));
    expect(halfMarathon).toBeGreaterThan(fiveK);
  });
});

describe('predictRaceTime', () => {
  it('roundtrips: predict time from VDOT derived from that same time', () => {
    const original = 20; // 20-minute 5K
    const vdot = computeVDOT(3.107, original);
    const predicted = predictRaceTime(vdot, 3.107);
    expect(predicted).toBeCloseTo(original, 0);
  });

  it('predicts a longer time for a longer race at same VDOT', () => {
    const vdot = 50;
    const fiveK = predictRaceTime(vdot, 3.107);
    const tenK = predictRaceTime(vdot, 6.214);
    expect(tenK).toBeGreaterThan(fiveK * 2); // 10K is more than 2× the 5K time
  });

  it('predicts a faster time for a higher VDOT', () => {
    const fast = predictRaceTime(55, 3.107);
    const slow = predictRaceTime(45, 3.107);
    expect(fast).toBeLessThan(slow);
  });
});

describe('computeTrainingZones', () => {
  it('returns all five zones', () => {
    const zones = computeTrainingZones(50);
    expect(zones).toHaveProperty('easy');
    expect(zones).toHaveProperty('marathon');
    expect(zones).toHaveProperty('threshold');
    expect(zones).toHaveProperty('interval');
    expect(zones).toHaveProperty('repetition');
  });

  it('zones are ordered correctly — easy is slower than threshold', () => {
    const zones = computeTrainingZones(50);
    const easyPace   = parseFloat(zones.easy.slow.replace(':', '.'));
    const threshPace = parseFloat(zones.threshold.fast.replace(':', '.'));
    expect(easyPace).toBeGreaterThan(threshPace); // higher min/mile = slower
  });

  it('each zone has slow and fast bounds', () => {
    const zones = computeTrainingZones(50);
    for (const zone of Object.values(zones)) {
      expect(zone).toHaveProperty('slow');
      expect(zone).toHaveProperty('fast');
      expect(zone.slow).toMatch(/^\d+:\d{2}$/);
      expect(zone.fast).toMatch(/^\d+:\d{2}$/);
    }
  });
});

describe('applyFeelingAdjustment', () => {
  it('level 3 (normal) leaves VDOT unchanged', () => {
    expect(applyFeelingAdjustment(50, 3)).toBe(50);
  });

  it('level 5 (peak) increases VDOT by 4%', () => {
    expect(applyFeelingAdjustment(50, 5)).toBeCloseTo(52, 1);
  });

  it('level 1 (fatigued) decreases VDOT by 6%', () => {
    expect(applyFeelingAdjustment(50, 1)).toBeCloseTo(47, 1);
  });

  it('unknown level defaults to 1.0 factor', () => {
    expect(applyFeelingAdjustment(50, 99)).toBe(50);
  });
});

describe('findBestReferenceRun', () => {
  it('returns null for empty logs', () => {
    expect(findBestReferenceRun([])).toBeNull();
  });

  it('ignores runs under 1 mile', () => {
    const logs = [{ date: '2026-01-01', distanceMiles: 0.5, durationMinutes: 5, averagePaceMinsPerMile: 10 }];
    expect(findBestReferenceRun(logs)).toBeNull();
  });

  it('ignores runs without pace data', () => {
    const logs = [{ date: '2026-01-01', distanceMiles: 3, durationMinutes: 25 }];
    expect(findBestReferenceRun(logs)).toBeNull();
  });

  it('picks the run with the highest computed VDOT', () => {
    const logs = [
      { date: '2026-01-01', distanceMiles: 3.1, durationMinutes: 25, averagePaceMinsPerMile: 8.06 },
      { date: '2026-01-08', distanceMiles: 3.1, durationMinutes: 20, averagePaceMinsPerMile: 6.45 },
    ];
    const best = findBestReferenceRun(logs);
    expect(best?.date).toBe('2026-01-08');
  });
});

describe('estimateVDOTFromProfile', () => {
  it('beginners get lower VDOT than elites', () => {
    const beginner = estimateVDOTFromProfile('beginner', 5);
    const elite    = estimateVDOTFromProfile('elite', 60);
    expect(elite).toBeGreaterThan(beginner);
  });

  it('higher mileage produces higher VDOT within same level', () => {
    const low  = estimateVDOTFromProfile('intermediate', 10);
    const high = estimateVDOTFromProfile('intermediate', 40);
    expect(high).toBeGreaterThan(low);
  });

  it('returns a sensible range for all levels', () => {
    const levels = ['beginner', 'intermediate', 'advanced', 'elite'];
    for (const level of levels) {
      const vdot = estimateVDOTFromProfile(level, 30);
      expect(vdot).toBeGreaterThan(20);
      expect(vdot).toBeLessThan(80);
    }
  });
});

describe('formatRaceTime', () => {
  it('formats sub-hour times as M:SS', () => {
    expect(formatRaceTime(20)).toBe('20:00');
    expect(formatRaceTime(20.5)).toBe('20:30');
  });

  it('formats hour-plus times as H:MM:SS', () => {
    expect(formatRaceTime(90)).toBe('1:30:00');
    expect(formatRaceTime(125.5)).toBe('2:05:30');
  });
});

describe('formatPacePerMile', () => {
  it('formats pace correctly', () => {
    expect(formatPacePerMile(8)).toBe('8:00');
    expect(formatPacePerMile(8.5)).toBe('8:30');
    expect(formatPacePerMile(10.25)).toBe('10:15');
  });
});
