const { unlockNextLevel, recordResult, resetLevels } = require('./level-manager');

// Helper to create a sample levels array
function makeLevels(count) {
  var levels = [];
  for (var i = 0; i < count; i++) {
    levels.push({
      index: i + 1,
      imagePath: 'images/puzzles/level' + (i + 1) + '.jpg',
      imageRatio: '1:1',
      difficulty: 'easy',
      difficultyLabel: '简单',
      gridSize: 3,
      pieceType: 'regular',
      timeLimit: 120,
      starThresholds: { excellentSteps: 12, goodSteps: 20 },
      isUnlocked: i === 0,
      isCompleted: false,
      bestStars: 0
    });
  }
  return levels;
}

describe('unlockNextLevel', () => {
  test('unlocks the next level after current level', () => {
    var levels = makeLevels(5);
    var result = unlockNextLevel(levels, 1);
    expect(result[1].isUnlocked).toBe(true);
  });

  test('does not mutate the original array', () => {
    var levels = makeLevels(3);
    var result = unlockNextLevel(levels, 1);
    expect(levels[1].isUnlocked).toBe(false);
    expect(result).not.toBe(levels);
  });

  test('does not change other levels unlock status', () => {
    var levels = makeLevels(5);
    levels[0].isUnlocked = true;
    var result = unlockNextLevel(levels, 1);
    expect(result[0].isUnlocked).toBe(true);
    expect(result[2].isUnlocked).toBe(false);
    expect(result[3].isUnlocked).toBe(false);
    expect(result[4].isUnlocked).toBe(false);
  });

  test('does nothing when currentLevel equals levels.length (last level)', () => {
    var levels = makeLevels(3);
    var result = unlockNextLevel(levels, 3);
    result.forEach(function (level, idx) {
      expect(level.isUnlocked).toBe(levels[idx].isUnlocked);
    });
  });

  test('does nothing when currentLevel exceeds levels.length', () => {
    var levels = makeLevels(3);
    var result = unlockNextLevel(levels, 10);
    result.forEach(function (level, idx) {
      expect(level.isUnlocked).toBe(levels[idx].isUnlocked);
    });
  });
});

describe('recordResult', () => {
  test('marks the level as completed', () => {
    var levels = makeLevels(3);
    var result = recordResult(levels, 0, 2);
    expect(result[0].isCompleted).toBe(true);
  });

  test('sets bestStars to the new stars when higher', () => {
    var levels = makeLevels(3);
    var result = recordResult(levels, 0, 3);
    expect(result[0].bestStars).toBe(3);
  });

  test('keeps bestStars when existing is higher', () => {
    var levels = makeLevels(3);
    levels[0].bestStars = 3;
    var result = recordResult(levels, 0, 1);
    expect(result[0].bestStars).toBe(3);
  });

  test('does not mutate the original array', () => {
    var levels = makeLevels(3);
    var result = recordResult(levels, 0, 2);
    expect(levels[0].isCompleted).toBe(false);
    expect(levels[0].bestStars).toBe(0);
    expect(result).not.toBe(levels);
  });

  test('does not change other levels', () => {
    var levels = makeLevels(3);
    var result = recordResult(levels, 1, 2);
    expect(result[0].isCompleted).toBe(false);
    expect(result[0].bestStars).toBe(0);
    expect(result[2].isCompleted).toBe(false);
    expect(result[2].bestStars).toBe(0);
  });
});

describe('resetLevels', () => {
  test('resets all levels and unlocks only the first', () => {
    var levels = makeLevels(3);
    levels[0].isUnlocked = true;
    levels[0].isCompleted = true;
    levels[0].bestStars = 3;
    levels[1].isUnlocked = true;
    levels[1].isCompleted = true;
    levels[1].bestStars = 2;
    levels[2].isUnlocked = true;

    var result = resetLevels(levels);
    expect(result[0].isUnlocked).toBe(true);
    expect(result[0].isCompleted).toBe(false);
    expect(result[0].bestStars).toBe(0);
    expect(result[1].isUnlocked).toBe(false);
    expect(result[1].isCompleted).toBe(false);
    expect(result[1].bestStars).toBe(0);
    expect(result[2].isUnlocked).toBe(false);
    expect(result[2].isCompleted).toBe(false);
    expect(result[2].bestStars).toBe(0);
  });

  test('does not mutate the original array', () => {
    var levels = makeLevels(2);
    levels[0].isCompleted = true;
    levels[0].bestStars = 3;
    var result = resetLevels(levels);
    expect(levels[0].isCompleted).toBe(true);
    expect(levels[0].bestStars).toBe(3);
    expect(result).not.toBe(levels);
  });

  test('handles single level array', () => {
    var levels = makeLevels(1);
    var result = resetLevels(levels);
    expect(result[0].isUnlocked).toBe(true);
    expect(result[0].isCompleted).toBe(false);
    expect(result[0].bestStars).toBe(0);
  });

  test('preserves non-runtime fields', () => {
    var levels = makeLevels(2);
    var result = resetLevels(levels);
    expect(result[0].imagePath).toBe('images/puzzles/level1.jpg');
    expect(result[0].difficulty).toBe('easy');
    expect(result[1].imagePath).toBe('images/puzzles/level2.jpg');
  });
});
