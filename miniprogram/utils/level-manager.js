/**
 * 关卡管理器 - 负责关卡配置加载与校验
 * 文件：miniprogram/utils/level-manager.js
 */

const VALID_IMAGE_RATIOS = ['1:1', '4:3'];
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];
const VALID_PIECE_TYPES = ['regular', 'irregular'];

/**
 * 校验配置文件数据的合法性
 * @param {Object} configData - 从 JSON 解析的原始配置数据
 * @returns {{valid: boolean, errors: Array<string>}}
 */
function validateConfig(configData) {
  const errors = [];

  // 校验顶层结构
  if (!configData || typeof configData !== 'object') {
    errors.push('配置数据必须是一个对象');
    return { valid: false, errors };
  }

  // 校验 totalLevels
  if (!Number.isInteger(configData.totalLevels) || configData.totalLevels <= 0) {
    errors.push('totalLevels 必须是正整数');
  }

  // 校验 levels 数组存在
  if (!Array.isArray(configData.levels)) {
    errors.push('levels 必须是一个数组');
    return { valid: false, errors };
  }

  // 校验 totalLevels 与 levels 数组长度一致性
  if (Number.isInteger(configData.totalLevels) && configData.totalLevels > 0) {
    if (configData.totalLevels !== configData.levels.length) {
      errors.push(
        'totalLevels(' + configData.totalLevels + ') 与 levels 数组长度(' + configData.levels.length + ') 不一致'
      );
    }
  }

  // 校验每个关卡
  configData.levels.forEach(function (level, idx) {
    var prefix = '关卡[' + (idx + 1) + ']: ';

    // 校验关卡序号连续性（从1开始）
    if (!Number.isInteger(level.level) || level.level !== idx + 1) {
      errors.push(prefix + 'level 序号应为 ' + (idx + 1) + '，实际为 ' + level.level);
    }

    // 校验 image 非空字符串
    if (typeof level.image !== 'string' || level.image.length === 0) {
      errors.push(prefix + 'image 必须是非空字符串');
    }

    // 校验 imageRatio（可选，不填则自动检测）
    if (level.imageRatio !== undefined && VALID_IMAGE_RATIOS.indexOf(level.imageRatio) === -1) {
      errors.push(prefix + 'imageRatio 如果指定，必须是 "1:1" 或 "4:3"，实际为 "' + level.imageRatio + '"');
    }

    // 校验 difficulty
    if (VALID_DIFFICULTIES.indexOf(level.difficulty) === -1) {
      errors.push(prefix + 'difficulty 必须是 "easy"、"medium" 或 "hard"，实际为 "' + level.difficulty + '"');
    }

    // 校验 gridSize
    if (!Number.isInteger(level.gridSize) || level.gridSize <= 0) {
      errors.push(prefix + 'gridSize 必须是正整数');
    }

    // 校验 pieceType
    if (VALID_PIECE_TYPES.indexOf(level.pieceType) === -1) {
      errors.push(prefix + 'pieceType 必须是 "regular" 或 "irregular"，实际为 "' + level.pieceType + '"');
    }

    // 校验 timeLimit
    if (!Number.isInteger(level.timeLimit) || level.timeLimit <= 0) {
      errors.push(prefix + 'timeLimit 必须是正整数');
    }

    // 校验 starThresholds
    if (!level.starThresholds || typeof level.starThresholds !== 'object') {
      errors.push(prefix + 'starThresholds 必须是一个对象');
    } else {
      var st = level.starThresholds;
      if (!Number.isInteger(st.excellentSteps) || st.excellentSteps <= 0) {
        errors.push(prefix + 'starThresholds.excellentSteps 必须是正整数');
      }
      if (!Number.isInteger(st.goodSteps) || st.goodSteps <= 0) {
        errors.push(prefix + 'starThresholds.goodSteps 必须是正整数');
      }
      if (
        Number.isInteger(st.excellentSteps) && st.excellentSteps > 0 &&
        Number.isInteger(st.goodSteps) && st.goodSteps > 0 &&
        st.excellentSteps >= st.goodSteps
      ) {
        errors.push(prefix + 'starThresholds.excellentSteps(' + st.excellentSteps + ') 必须小于 goodSteps(' + st.goodSteps + ')');
      }
    }
  });

  return {
    valid: errors.length === 0,
    errors: errors
  };
}

/**
 * 难度等级对应的中文标签映射
 */
var DIFFICULTY_LABELS = {
  easy: '简单',
  medium: '中等',
  hard: '困难'
};

/**
 * 将配置项转换为运行时 LevelData
 * @param {Object} item - 单个关卡配置项
 * @returns {Object} LevelData
 */
function toLevelData(item) {
  return {
    index: item.level,
    imagePath: item.image,
    imageRatio: item.imageRatio,
    difficulty: item.difficulty,
    difficultyLabel: item.difficultyLabel || DIFFICULTY_LABELS[item.difficulty] || '',
    gridSize: item.gridSize,
    pieceType: item.pieceType,
    timeLimit: item.timeLimit,
    starThresholds: {
      excellentSteps: item.starThresholds.excellentSteps,
      goodSteps: item.starThresholds.goodSteps
    },
    isUnlocked: false,
    isCompleted: false,
    bestStars: 0
  };
}

/**
 * 从配置数据初始化关卡数据
 * @param {Object} configData - 配置数据对象（通过 require 加载）
 * @returns {Array<LevelData>}
 * @throws {Error} 当配置数据格式不合法时抛出错误
 */
function loadLevelsFromConfig(configData) {
  if (!configData) {
    throw new Error('关卡配置加载失败: 配置数据为空');
  }

  var result = validateConfig(configData);
  if (!result.valid) {
    throw new Error('关卡配置格式错误: ' + result.errors.join('; '));
  }

  return configData.levels.map(toLevelData);
}

/**
 * 解锁下一关
 * @param {Array<LevelData>} levels - 关卡数据
 * @param {number} currentLevel - 当前通关的关卡序号
 * @returns {Array<LevelData>} 更新后的关卡数据（新数组，不修改原数组）
 */
function unlockNextLevel(levels, currentLevel) {
  return levels.map(function (level, idx) {
    if (idx === currentLevel && currentLevel < levels.length) {
      return Object.assign({}, level, { isUnlocked: true });
    }
    return Object.assign({}, level);
  });
}

/**
 * 记录关卡通关结果
 * @param {Array<LevelData>} levels - 关卡数据
 * @param {number} levelIndex - 关卡序号（0-based index in array）
 * @param {number} stars - 获得星数
 * @returns {Array<LevelData>} 更新后的关卡数据（新数组，不修改原数组）
 */
function recordResult(levels, levelIndex, stars) {
  return levels.map(function (level, idx) {
    if (idx === levelIndex) {
      return Object.assign({}, level, {
        isCompleted: true,
        bestStars: Math.max(level.bestStars, stars)
      });
    }
    return Object.assign({}, level);
  });
}

/**
 * 重置关卡进度（仅解锁第一关）
 * @param {Array<LevelData>} levels - 关卡数据
 * @returns {Array<LevelData>} 重置后的关卡数据
 */
function resetLevels(levels) {
  return levels.map(function (level, idx) {
    return Object.assign({}, level, {
      isUnlocked: idx === 0,
      isCompleted: false,
      bestStars: 0
    });
  });
}

module.exports = {
  validateConfig: validateConfig,
  loadLevelsFromConfig: loadLevelsFromConfig,
  unlockNextLevel: unlockNextLevel,
  recordResult: recordResult,
  resetLevels: resetLevels
};
