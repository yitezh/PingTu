const { getDifficultyConfig } = require('./difficulty');

// Sample config matching levels.json structure
const levelsConfig = [
  {
    level: 1,
    image: 'images/puzzles/level1.jpg',
    imageRatio: '1:1',
    difficulty: 'easy',
    difficultyLabel: '简单',
    gridSize: 3,
    pieceType: 'regular',
    timeLimit: 120,
    starThresholds: { excellentSteps: 12, goodSteps: 20 }
  },
  {
    level: 2,
    image: 'images/puzzles/level2.jpg',
    imageRatio: '4:3',
    difficulty: 'medium',
    difficultyLabel: '中等',
    gridSize: 4,
    pieceType: 'regular',
    timeLimit: 180,
    starThresholds: { excellentSteps: 25, goodSteps: 40 }
  },
  {
    level: 3,
    image: 'images/puzzles/level3.jpg',
    imageRatio: '1:1',
    difficulty: 'hard',
    difficultyLabel: '困难',
    gridSize: 5,
    pieceType: 'irregular',
    timeLimit: 300,
    starThresholds: { excellentSteps: 40, goodSteps: 65 }
  }
];

describe('getDifficultyConfig', () => {
  test('returns correct config for level 1 (easy)', () => {
    const config = getDifficultyConfig(levelsConfig, 1);
    expect(config).toEqual({
      difficulty: 'easy',
      difficultyLabel: '简单',
      gridSize: 3,
      pieceType: 'regular',
      timeLimit: 120,
      starThresholds: { excellentSteps: 12, goodSteps: 20 }
    });
  });

  test('returns correct config for level 2 (medium)', () => {
    const config = getDifficultyConfig(levelsConfig, 2);
    expect(config).toEqual({
      difficulty: 'medium',
      difficultyLabel: '中等',
      gridSize: 4,
      pieceType: 'regular',
      timeLimit: 180,
      starThresholds: { excellentSteps: 25, goodSteps: 40 }
    });
  });

  test('returns correct config for level 3 (hard)', () => {
    const config = getDifficultyConfig(levelsConfig, 3);
    expect(config).toEqual({
      difficulty: 'hard',
      difficultyLabel: '困难',
      gridSize: 5,
      pieceType: 'irregular',
      timeLimit: 300,
      starThresholds: { excellentSteps: 40, goodSteps: 65 }
    });
  });

  test('throws error for non-existent level index', () => {
    expect(() => getDifficultyConfig(levelsConfig, 99)).toThrow('关卡序号 99 在配置中不存在');
  });

  test('throws error for level index 0', () => {
    expect(() => getDifficultyConfig(levelsConfig, 0)).toThrow('关卡序号 0 在配置中不存在');
  });

  test('throws error for negative level index', () => {
    expect(() => getDifficultyConfig(levelsConfig, -1)).toThrow('关卡序号 -1 在配置中不存在');
  });

  test('throws error when levelsConfig is empty', () => {
    expect(() => getDifficultyConfig([], 1)).toThrow('关卡序号 1 在配置中不存在');
  });

  test('returned config does not include extra fields like image or imageRatio', () => {
    const config = getDifficultyConfig(levelsConfig, 1);
    expect(config).not.toHaveProperty('image');
    expect(config).not.toHaveProperty('imageRatio');
    expect(config).not.toHaveProperty('level');
  });
});
