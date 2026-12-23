import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import React from 'react';
import { Mascot, MascotMood } from './Mascot';

const drawings = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('img')).map((img) => ({
    className: img.className,
    svg: decodeURIComponent(img.src.replace('data:image/svg+xml,', '')),
  }));

describe('Mascot', () => {
  it('is drawn as images, with no inline shapes for night-mode tools to recolour', () => {
    const { container } = render(<Mascot />);

    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelectorAll('[fill], [stroke]')).toHaveLength(0);
    expect(container.querySelectorAll('img[src^="data:image/svg+xml,"]')).toHaveLength(2);
  });

  it('outlines the light theme in black and the dark theme in white', () => {
    const { container } = render(<Mascot />);
    const [light, dark] = drawings(container);

    expect(light.className).toContain('dark:hidden');
    expect(light.svg).toContain('stroke="#000000"');
    expect(light.svg).not.toContain('stroke="#FFFFFF"');

    expect(dark.className).toContain('hidden dark:block');
    expect(dark.svg).toContain('stroke="#FFFFFF"');
    expect(dark.svg).not.toContain('stroke="#000000"');
  });

  it('keeps the pupils black in both themes', () => {
    const { container } = render(<Mascot mood="neutral" />);

    for (const { svg } of drawings(container)) {
      expect(svg.match(/r="6" fill="black"/g)).toHaveLength(2);
    }
  });

  it('draws a different picture for each mood', () => {
    const moods: MascotMood[] = ['neutral', 'happy', 'thinking'];
    const pictures = moods.map((mood) => {
      const { container, unmount } = render(<Mascot mood={mood} />);
      const [light] = drawings(container);
      unmount();
      return light.svg;
    });

    expect(new Set(pictures).size).toBe(moods.length);
  });

  it('takes its mood from the feedback unless one is given', () => {
    const mood = (ui: React.ReactElement) => render(ui).container.querySelector('[data-mood]')?.getAttribute('data-mood');

    expect(mood(<Mascot />)).toBe('neutral');
    expect(mood(<Mascot feedback="correct" />)).toBe('happy');
    expect(mood(<Mascot feedback="incorrect" />)).toBe('thinking');
    expect(mood(<Mascot feedback="incorrect" mood="happy" />)).toBe('happy');
  });
});
