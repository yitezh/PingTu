const { calculateStars, updateBestStars } = require('./star-rating');

// Sample config for testing
const easyConfig = {
  starThresholds: { excellentSteps: 12, goodSteps: 20 }
};

const hardConfig = {
  starThresholds: { excellentSteps: 40, goodSteps: 65 }
};

describe('calculateStars', () => {
  test('returns 3 stars when time ratio >= 0.6 and steps <= excellentSteps', () => {
    // 72/120 = 0.6, steps 10 <= 12
    expect(calculateStars(72, 120, 10, easyConfig)).toBe(3);
  });

  test('returns 3 stars at exact boundary (time ratio = 0.6, steps = excellentSteps)', () => {
    // 72/120 = 0.6, steps 12 = 12
    expect(calculateStars(72, 120, 12, easyConfig)).toBe(3);
  });

  test('returns 2 stars when time ratio >= 0.3 and steps <= goodSteps but not 3-star', () => {
    // 36/120 = 0.3, steps 15 <= 20
    expect(calculateStars(36, 120, 15, easyConfig)).toBe(2);
  });

  test('returns 2 stars at exact boundary (time ratio = 0.3, steps = goodSteps)', () => {
    // 36/120 = 0.3, steps 20 = 20
    expect(calculateStars(36, 120, 20, easyConfig)).toBe(2);
  });

  test('returns 2 stars when time ratio >= 0.6 but steps > excellentSteps and <= goodSteps', () => {
    // 72/120 = 0.6, steps 15 > 12 but <= 20
    expect(calculateStars(72, 120, 15, easyConfig)).toBe(2);
  });

  test('returns 1 star when time ratio < 0.3', () => {
    // 30/120 = 0.25, steps 10 <= 12
    expect(calculateStars(30, 120, 10, easyConfig)).toBe(1);
  });

  test('returns 1 star when steps > goodSteps', () => {
    // 72/120 = 0.6, steps 25 > 20
    expect(calculateStars(72, 120, 25, easyConfig)).toBe(1);
  });

  test('returns 1 star when both conditions fail', () => {
    // 10/120 = 0.083, steps 30 > 20
    expect(calculateStars(10, 120, 30, easyConfig)).toBe(1);
  });

  test('handles totalTime of 0 gracefully (returns 1 star)', () => {
    expect(calculateStars(0, 0, 5, easyConfig)).toBe(1);
  });

  test('works with hard difficulty config', () => {
    // 200/300 = 0.667, steps 35 <= 40
    expect(calculateStars(200, 300, 35, hardConfig)).toBe(3);
  });

  test('returns 2 stars for hard config at boundary', () => {
    // 90/300 = 0.3, steps 65 = 65
    expect(calculateStars(90, 300, 65, hardConfig)).toBe(2);
  });
});

describe('updateBestStars', () => {
  test('returns newStars when higher than currentBest', () => {
    expect(updateBestStars(1, 3)).toBe(3);
  });

  test('returns currentBest when higher than newStars', () => {
    expect(updateBestStars(3, 1)).toBe(3);
  });

  test('returns same value when both are equal', () => {
    expect(updateBestStars(2, 2)).toBe(2);
  });

  test('handles currentBest of 0 (no previous record)', () => {
    expect(updateBestStars(0, 2)).toBe(2);
  });

  test('returns currentBest when newStars is 1 and currentBest is 3', () => {
    expect(updateBestStars(3, 1)).toBe(3);
  });
});
