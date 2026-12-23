import { describe, it, expect } from 'vitest';
import { presets, Preset } from './presets';
import { TestParameters, defaultTestParameters } from './testParameters';
import { generateProblem, sanitizeParameters, MathProblem } from './utils/mathLogic';

const settingsFor = (preset: Preset): TestParameters => ({ ...defaultTestParameters, ...preset.content });
const bySlug = (slug: string) => presets.find((preset) => preset.slug === slug)!;
const sample = (preset: Preset, count = 500): MathProblem[] =>
  Array.from({ length: count }, () => {
    const operations = preset.content.operations;
    return generateProblem(settingsFor(preset), operations[Math.floor(Math.random() * operations.length)]);
  });

describe('presets', () => {
  it('have unique names made of lowercase words and one number', () => {
    const slugs = presets.map((preset) => preset.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z]+(-[a-z]+)*-\d+$/);
    }
  });

  it('are valid settings that need no repair', () => {
    for (const preset of presets) {
      const settings = settingsFor(preset);
      expect(sanitizeParameters(settings), preset.slug).toEqual(settings);
    }
  });

  it('each describe a different exercise', () => {
    const contents = presets.map((preset) => JSON.stringify(preset.content));
    expect(new Set(contents).size).toBe(presets.length);
  });

  describe('what children actually get', () => {
    it.each(['add-sub-50', 'add-sub-100', 'add-sub-1000'])('%s never leaves its number range', (slug) => {
      const limit = Number(slug.split('-').pop());
      for (const p of sample(bySlug(slug))) {
        expect(p.num1).toBeLessThanOrEqual(limit);
        expect(p.num2).toBeLessThanOrEqual(limit);
        expect(p.answer).toBeLessThanOrEqual(limit);
        expect(p.answer).toBeGreaterThanOrEqual(0);
      }
    });

    it('multi-100 is the times tables up to 10 × 10', () => {
      const problems = sample(bySlug('multi-100'), 1000);
      for (const p of problems) {
        expect(p.num1).toBeLessThanOrEqual(10);
        expect(p.num2).toBeLessThanOrEqual(10);
      }
      expect(Math.max(...problems.map((p) => p.answer))).toBeGreaterThan(80);
    });

    it('multi-6789 only asks the tables of six to nine and skips the trivial facts', () => {
      for (const p of sample(bySlug('multi-6789'))) {
        expect([6, 7, 8, 9]).toContain(p.num2);
        expect(p.num1).toBeGreaterThanOrEqual(2);
        expect(p.num1).toBeLessThanOrEqual(9);
      }
    });

    it('div-100 is the times tables backwards', () => {
      for (const p of sample(bySlug('div-100'), 1000)) {
        expect(p.num1).toBeLessThanOrEqual(100);
        expect(p.num2).toBeLessThanOrEqual(10);
        expect(p.answer).toBeLessThanOrEqual(10);
        expect(Number.isInteger(p.answer)).toBe(true);
      }
    });

    it('multi-1000 multiplies one digit by two digits and stays below 1000', () => {
      for (const p of sample(bySlug('multi-1000'))) {
        expect(String(p.num1)).toHaveLength(1);
        expect(String(p.num2)).toHaveLength(2);
        expect(p.answer).toBeLessThan(1000);
      }
    });

    it('div-1000 divides three-digit numbers by one digit without a remainder', () => {
      for (const p of sample(bySlug('div-1000'))) {
        expect(p.num1).toBeGreaterThanOrEqual(100);
        expect(p.num1).toBeLessThanOrEqual(1000);
        expect(p.num2).toBeGreaterThanOrEqual(2);
        expect(p.num2).toBeLessThanOrEqual(9);
        expect(Number.isInteger(p.answer)).toBe(true);
      }
    });

    it('round-1000 rounds three-digit numbers to tens and hundreds, never down to zero', () => {
      const targets = new Set<number>();
      for (const p of sample(bySlug('round-1000'))) {
        targets.add(p.num2);
        expect(p.num1).toBeGreaterThan(100);
        expect(p.num1).toBeLessThan(1000);
        expect(p.answer).toBeGreaterThan(0);
      }
      expect([...targets].sort((a, b) => a - b)).toEqual([10, 100]);
    });

    it('compare-1000 compares three-digit numbers', () => {
      for (const p of sample(bySlug('compare-1000'))) {
        expect(String(p.num1)).toHaveLength(3);
        expect(String(p.num2)).toHaveLength(3);
        expect(p.addends).toBeUndefined();
      }
    });
  });
});
