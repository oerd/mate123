import { describe, it, expect } from 'vitest';
import { decodeShareCode, encodeShareCode, findPreset, readSharedPath, sharePath } from './shareLink';
import {
  OPERAND_LIMIT,
  TestParameters,
  allOperations,
  comparisonModeOptions,
  numberOfResultsOptions,
  roundingAnswersOptions,
  roundingNearestOptions,
} from '../testParameters';
import { presets } from '../presets';

const base: TestParameters = {
  firstOperandMin: 1,
  firstOperandMax: 10,
  secondOperandMin: 1,
  secondOperandMax: 10,
  operations: ['addition', 'subtraction'],
  resultMax: null,
  numberOfResults: 6,
  sortResults: false,
  roundingNearest: [10],
  roundingAnswers: 2,
  roundingNumberLine: false,
  comparisonModes: ['numbers'],
};

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];
const subset = <T,>(items: T[]): T[] => {
  const chosen = items.filter(() => Math.random() < 0.5);
  return chosen.length > 0 ? chosen : [pick(items)];
};
const between = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

function randomSettings(): TestParameters {
  const first = [between(0, 1000), between(0, 1000)].sort((a, b) => a - b);
  const second = Math.random() < 0.3 ? first : [between(0, 1000), between(0, 1000)].sort((a, b) => a - b);
  return {
    firstOperandMin: first[0],
    firstOperandMax: first[1],
    secondOperandMin: second[0],
    secondOperandMax: second[1],
    operations: allOperations,
    resultMax: Math.random() < 0.5 ? null : between(1, 5000),
    numberOfResults: pick(numberOfResultsOptions),
    sortResults: Math.random() < 0.5,
    roundingNearest: subset(roundingNearestOptions),
    roundingAnswers: pick(roundingAnswersOptions),
    roundingNumberLine: Math.random() < 0.5,
    comparisonModes: subset(comparisonModeOptions),
  };
}

describe('share links', () => {
  describe('what a link looks like', () => {
    it('names the operations and leaves out everything that is default', () => {
      expect(encodeShareCode(base)).toBe('add-sub');
      expect(encodeShareCode({ ...base, operations: ['division'] })).toBe('div');
    });

    it('writes one range when both operands share it and two when they differ', () => {
      expect(encodeShareCode({ ...base, firstOperandMax: 20, secondOperandMax: 20 })).toBe('add-sub-1-20');
      expect(encodeShareCode({ ...base, firstOperandMin: 5, firstOperandMax: 50, secondOperandMin: 3, secondOperandMax: 25 }))
        .toBe('add-sub-5-50-3-25');
      expect(encodeShareCode({ ...base, secondOperandMin: 3, secondOperandMax: 7 })).toBe('add-sub-1-10-3-7');
    });

    it('appends only the options that were changed', () => {
      expect(encodeShareCode({ ...base, resultMax: 15, numberOfResults: 4, sortResults: true })).toBe('add-sub-max15-n4-sorted');
      expect(encodeShareCode({
        ...base,
        operations: ['rounding', 'comparison'],
        roundingNearest: [100, 1000],
        roundingAnswers: 4,
        roundingNumberLine: true,
        comparisonModes: ['numbers', 'sums'],
      })).toBe('round-compare-to100-to1000-nums-sums-r4-line');
    });

    it('lists operations in a fixed order whatever order they were switched on in', () => {
      expect(encodeShareCode({ ...base, operations: ['division', 'addition', 'multiplication'] })).toBe('add-multi-div');
    });

    it('leaves out rounding and comparison options while those operations are off', () => {
      expect(encodeShareCode({ ...base, roundingNearest: [1000], roundingAnswers: 4, roundingNumberLine: true, comparisonModes: ['sums'] }))
        .toBe('add-sub');
    });

    it('uses only lowercase letters, digits and hyphens', () => {
      for (let i = 0; i < 300; i++) {
        expect(encodeShareCode(randomSettings())).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      }
    });
  });

  describe('reading a link back', () => {
    it('restores exactly what was shared', () => {
      for (let i = 0; i < 300; i++) {
        const settings = randomSettings();
        expect(decodeShareCode(encodeShareCode(settings))).toEqual(settings);
      }
    });

    it('fills everything a link does not mention with the fixed defaults', () => {
      expect(decodeShareCode('multi')).toEqual({ ...base, operations: ['multiplication'] });
      expect(decodeShareCode('add-sub')).toEqual(base);
    });

    it('produces the same link again after a round trip', () => {
      for (let i = 0; i < 300; i++) {
        const settings = { ...randomSettings(), operations: subset(allOperations) };
        const code = encodeShareCode(settings);
        const decoded = decodeShareCode(code);
        expect(decoded).not.toBeNull();
        expect(encodeShareCode(decoded!)).toBe(code);
      }
    });

    it('keeps the meaning of links that are already out there', () => {
      expect(decodeShareCode('add-sub-1-20-max20-n4-sorted')).toEqual({
        ...base,
        firstOperandMax: 20,
        secondOperandMax: 20,
        resultMax: 20,
        numberOfResults: 4,
        sortResults: true,
      });
      expect(decodeShareCode('multi-div-2-100-2-9')).toEqual({
        ...base,
        operations: ['multiplication', 'division'],
        firstOperandMin: 2,
        firstOperandMax: 100,
        secondOperandMin: 2,
        secondOperandMax: 9,
      });
      expect(decodeShareCode('round-compare-to100-to1000-sums-r4-line')).toEqual({
        ...base,
        operations: ['rounding', 'comparison'],
        roundingNearest: [100, 1000],
        roundingAnswers: 4,
        roundingNumberLine: true,
        comparisonModes: ['sums'],
      });
    });
  });

  describe('forgiving input', () => {
    it('ignores case, stray punctuation and whatever separator was typed', () => {
      const expected = decodeShareCode('add-sub-1-20-n4');
      for (const typed of ['ADD-SUB-1-20-N4', 'add_sub_1_20_n4', 'add sub 1 20 n4', 'add–sub–1–20–n4', 'add-sub-1-20-n4.', '(add-sub-1-20-n4)', 'add%20sub%201%2020%20n4']) {
        expect(decodeShareCode(typed), typed).toEqual(expected);
      }
    });

    it('reads a broken escape as plain characters instead of failing', () => {
      expect(decodeShareCode('multi-100-%E0%A4%A')).toEqual(decodeShareCode('multi-100'));
    });

    it('skips options it does not know so newer links still open', () => {
      expect(decodeShareCode('multi-timer30-n4-shiny')).toEqual({ ...base, operations: ['multiplication'], numberOfResults: 4 });
    });

    it('repairs values instead of failing', () => {
      const decoded = decodeShareCode('add-50-1-5000-3-n5-max0');
      expect(decoded).toMatchObject({
        firstOperandMin: 1,
        firstOperandMax: 50,
        secondOperandMin: 3,
        secondOperandMax: 1000,
        numberOfResults: 6,
        resultMax: null,
      });
    });

    it('rejects text that is not a link at all', () => {
      for (const junk of ['', '-', 'settings', 'favicon', 'hello-world', '100', 'n4-sorted', 'wp-login.php']) {
        expect(decodeShareCode(junk), junk).toBeNull();
      }
    });

    it('rejects a range it cannot read rather than guessing', () => {
      expect(decodeShareCode('multi-10')).toBeNull();
      expect(decodeShareCode('add-sub-1-20-30')).toBeNull();
      expect(decodeShareCode('add-sub-1-2-3-4-5')).toBeNull();
    });
  });

  describe('presets', () => {
    it('opens every preset by its name', () => {
      for (const preset of presets) {
        expect(decodeShareCode(preset.slug), preset.slug).toEqual({ ...base, ...preset.content });
      }
    });

    it('shares settings that match a preset under the preset name', () => {
      for (const preset of presets) {
        expect(encodeShareCode({ ...base, ...preset.content }), preset.slug).toBe(preset.slug);
      }
    });

    it('recognises a preset when its options are chosen by hand', () => {
      const byHand: TestParameters = {
        ...base,
        operations: ['subtraction', 'addition'],
        firstOperandMax: 50,
        secondOperandMax: 50,
        resultMax: 50,
      };
      expect(findPreset(byHand)?.slug).toBe('add-sub-50');
      expect(encodeShareCode(byHand)).toBe('add-sub-50');
      expect(findPreset({ ...byHand, resultMax: null })).toBeNull();
      expect(encodeShareCode({ ...byHand, resultMax: null })).toBe('add-sub-1-50');
    });

    it('keeps the preset name when only the look of the answers differs', () => {
      const tuned = { ...base, ...presets.find((preset) => preset.slug === 'multi-100')!.content, numberOfResults: 4, sortResults: true };
      expect(findPreset(tuned)?.slug).toBe('multi-100');
      expect(encodeShareCode(tuned)).toBe('multi-100-n4-sorted');
      expect(decodeShareCode('multi-100-n4-sorted')).toEqual(tuned);
    });

    it('ignores rounding and comparison options a preset does not use', () => {
      const multi = { ...base, ...presets.find((preset) => preset.slug === 'multi-100')!.content };
      expect(findPreset({ ...multi, roundingNearest: [1000], comparisonModes: ['sums'] })?.slug).toBe('multi-100');
    });

    it('reads a range that starts like a preset name as a range', () => {
      for (const preset of presets) {
        const start = Number(preset.slug.split('-').pop());
        if (start > OPERAND_LIMIT) continue;
        const bothFromStart = { ...base, operations: preset.content.operations, firstOperandMin: start, firstOperandMax: 1000, secondOperandMin: start, secondOperandMax: 1000 };
        const firstFromStart = { ...bothFromStart, secondOperandMin: 2, secondOperandMax: 9 };

        for (const settings of [bothFromStart, firstFromStart]) {
          expect(decodeShareCode(encodeShareCode(settings)), encodeShareCode(settings)).toEqual(settings);
        }
      }
      expect(decodeShareCode('multi-100-650')).toMatchObject({ firstOperandMin: 100, firstOperandMax: 650, secondOperandMin: 100, secondOperandMax: 650 });
      expect(decodeShareCode('add-sub-50-80-n4')).toMatchObject({ firstOperandMin: 50, firstOperandMax: 80, resultMax: null, numberOfResults: 4 });
    });

    it('lets an option override part of a preset', () => {
      expect(decodeShareCode('add-sub-100-max60')).toMatchObject({ firstOperandMax: 100, resultMax: 60 });
    });
  });

  describe('paths', () => {
    it('puts every link under /s/', () => {
      expect(sharePath(base)).toBe('/s/add-sub');
      expect(sharePath({ ...base, ...presets[0].content })).toBe(`/s/${presets[0].slug}`);
    });

    it('reads back the path it writes', () => {
      for (let i = 0; i < 100; i++) {
        const settings = randomSettings();
        expect(readSharedPath(sharePath(settings))).toEqual(settings);
      }
    });

    it('reads a link from the segment after /s/', () => {
      expect(readSharedPath('/s/multi-100')?.operations).toEqual(['multiplication']);
      expect(readSharedPath('/s/multi-100/')?.operations).toEqual(['multiplication']);
      expect(readSharedPath('/s/add-sub-1-20')?.firstOperandMax).toBe(20);
      expect(readSharedPath('/s/Multi_100.')?.operations).toEqual(['multiplication']);
    });

    it('keeps the root of the site free for other pages', () => {
      for (const path of ['/multi-100', '/add-sub-1-20', '/add-sub', '/multi']) {
        expect(readSharedPath(path), path).toBeNull();
      }
    });

    it('leaves the app pages and anything deeper alone', () => {
      for (const path of ['/', '', '/s', '/s/', '/settings', '/s/multi-100/extra', '/s/add/sub', '/u/multi-100', '/sx/multi-100', '/icons/icon-192.png', '/sw.js']) {
        expect(readSharedPath(path), path).toBeNull();
      }
    });
  });
});
