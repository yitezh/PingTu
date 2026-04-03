/**
 * 难度系统模块
 * 从配置数据中获取指定关卡的难度配置
 */

/**
 * @typedef {Object} DifficultyConfig
 * @property {'easy'|'medium'|'hard'} difficulty - 难度等级
 * @property {string} difficultyLabel - 难度中文标签
 * @property {number} gridSize - 网格尺寸 (3/4/5)
 * @property {'regular'|'irregular'} pieceType - 分块类型
 * @property {number} timeLimit - 倒计时秒数
 * @property {Object} starThresholds - 星级评分阈值
 * @property {number} starThresholds.excellentSteps - 3星步数上限
 * @property {number} starThresholds.goodSteps - 2星步数上限
 */

/**
 * 从配置数据中获取指定关卡的难度配置
 * @param {Array<Object>} levelsConfig - 从 levels.json 加载的关卡配置数组
 * @param {number} levelIndex - 关卡序号 (从1开始)
 * @returns {DifficultyConfig}
 * @throws {Error} 当 levelIndex 在配置中不存在时抛出错误
 */
function getDifficultyConfig(levelsConfig, levelIndex) {
  var levelConfig = null;
  for (var i = 0; i < levelsConfig.length; i++) {
    if (levelsConfig[i].level === levelIndex) {
      levelConfig = levelsConfig[i];
      break;
    }
  }

  if (!levelConfig) {
    throw new Error('关卡序号 ' + levelIndex + ' 在配置中不存在');
  }

  return {
    difficulty: levelConfig.difficulty,
    difficultyLabel: levelConfig.difficultyLabel,
    gridSize: levelConfig.gridSize,
    pieceType: levelConfig.pieceType,
    timeLimit: levelConfig.timeLimit,
    starThresholds: {
      excellentSteps: levelConfig.starThresholds.excellentSteps,
      goodSteps: levelConfig.starThresholds.goodSteps
    }
  };
}

module.exports = {
  getDifficultyConfig: getDifficultyConfig
};
