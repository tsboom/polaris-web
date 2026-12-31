import { test, expect } from '@playwright/test';

import { drawBlockLetters, traceBlocks } from '../src/block-letters';

test('names are drawn with blocks', () => {
    expect(drawBlockLetters('Hubo.ga', true)).toEqual([
        '█       █',
        '█▄▄ █ █ █▄▄  ▄▀▀▄',
        '█ █ █▄█ █▄█  ▀▄▄▀',
        '',
        '',
        '   ▄▀▀▄ ▄▀▀█',
        '▄  █▄▄█ █▄▄█',
        '    ▄▄▀',
    ]);
    expect(drawBlockLetters('Hubo.ga', false)).toHaveLength(4);
    expect(drawBlockLetters('Quiz', true)).toBeUndefined();
});

test('blocks next to each other are one shape', () => {
    expect(traceBlocks(['█▄▄', '▀'])).toEqual({ width: 18, height: 26, path: 'M0 0h6v10h-6zM6 5h12v5h-12zM0 16h6v5h-6z' });
});
