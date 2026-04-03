/**
 * 体力系统模块
 * 纯函数实现，不修改传入的状态对象
 */

const MAX_STAMINA = 5;

/**
 * 初始化体力值
 * @returns {StaminaState} { current: 5, max: 5 }
 */
function initStamina() {
  return { current: MAX_STAMINA, max: MAX_STAMINA };
}

/**
 * 消耗体力
 * @param {StaminaState} state - 当前体力状态
 * @returns {StaminaState} 新的体力状态，current 减 1（不低于 0）
 */
function consumeStamina(state) {
  return {
    current: Math.max(0, state.current - 1),
    max: state.max
  };
}

/**
 * 检查是否有足够体力
 * @param {StaminaState} state - 当前体力状态
 * @returns {boolean} current > 0
 */
function hasStamina(state) {
  return state.current > 0;
}

module.exports = {
  initStamina,
  consumeStamina,
  hasStamina
};
