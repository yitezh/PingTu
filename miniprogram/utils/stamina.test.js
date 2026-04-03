const { initStamina, consumeStamina, hasStamina } = require('./stamina');

describe('initStamina', () => {
  test('returns initial state with current and max both 5', () => {
    const state = initStamina();
    expect(state).toEqual({ current: 5, max: 5 });
  });
});

describe('consumeStamina', () => {
  test('decrements current by 1', () => {
    const state = { current: 5, max: 5 };
    const next = consumeStamina(state);
    expect(next.current).toBe(4);
    expect(next.max).toBe(5);
  });

  test('does not go below 0', () => {
    const state = { current: 0, max: 5 };
    const next = consumeStamina(state);
    expect(next.current).toBe(0);
  });

  test('does not mutate the original state', () => {
    const state = { current: 3, max: 5 };
    const next = consumeStamina(state);
    expect(state.current).toBe(3);
    expect(next).not.toBe(state);
  });

  test('works when current is 1 (goes to 0)', () => {
    const state = { current: 1, max: 5 };
    const next = consumeStamina(state);
    expect(next.current).toBe(0);
  });
});

describe('hasStamina', () => {
  test('returns true when current > 0', () => {
    expect(hasStamina({ current: 5, max: 5 })).toBe(true);
    expect(hasStamina({ current: 1, max: 5 })).toBe(true);
  });

  test('returns false when current is 0', () => {
    expect(hasStamina({ current: 0, max: 5 })).toBe(false);
  });
});
