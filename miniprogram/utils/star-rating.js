/**
 * 星级评分系统模块
 * 根据剩余时间占比和步数计算星级评分
 */

/**
 * 计算星级评分
 * @param {number} remainingTime - 剩余时间（秒）
 * @param {number} totalTime - 总时间（秒）
 * @param {number} steps - 已移动步数
 * @param {Object} config - 难度配置（含评分阈值）
 * @param {Object} config.starThresholds - 星级评分阈值
 * @param {number} config.starThresholds.excellentSteps - 3星步数上限
 * @param {number} config.starThresholds.goodSteps - 2星步数上限
 * @returns {number} 1-3 星
 */
function calculateStars(remainingTime, totalTime, steps, config) {
  var timeRatio = totalTime > 0 ? remainingTime / totalTime : 0;
  var thresholds = config.starThresholds;

  // 3 stars: time ratio >= 0.6 AND steps <= excellentSteps
  if (timeRatio >= 0.6 && steps <= thresholds.excellentSteps) {
    return 3;
  }

  // 2 stars: time ratio >= 0.3 AND steps <= goodSteps
  if (timeRatio >= 0.3 && steps <= thresholds.goodSteps) {
    return 2;
  }

  // 1 star: completed but didn't meet 2-star criteria
  return 1;
}

/**
 * 更新关卡最高星级
 * @param {number} currentBest - 当前最高星级
 * @param {number} newStars - 新获得星级
 * @returns {number} 更新后的最高星级
 */
function updateBestStars(currentBest, newStars) {
  return Math.max(currentBest, newStars);
}

module.exports = {
  calculateStars: calculateStars,
  updateBestStars: updateBestStars
};
