import { test, expect } from '@playwright/test';

import { parseDisplayNames } from '../src/display-names';

test('display names can have spaces, and incomplete ones are ignored', () => {
    const names = parseDisplayNames(" alice = Alice Smith, bob=Bobby,, =nobody, carol=, dave");
    expect([...names]).toEqual([["alice", "Alice Smith"], ["bob", "Bobby"]]);
});

test('there are no display names unless they are set', () => {
    expect(parseDisplayNames("").size).toBe(0);
});
