/**
 * 格式化时间为"分:秒"格式
 * @param {number} seconds - 秒数（非负整数）
 * @returns {string} 格式化后的时间字符串，如 "2:05"
 */
function formatTime(seconds) {
  var s = Math.max(0, Math.floor(seconds));
  var minutes = Math.floor(s / 60);
  var secs = s % 60;
  return minutes + ':' + (secs < 10 ? '0' : '') + secs;
}

/**
 * 创建计时器实例
 * @param {number} totalSeconds - 总秒数
 * @param {Function} onTick - 每秒回调 (remainingSeconds) => void
 * @param {Function} onTimeout - 超时回调
 * @returns {TimerInstance}
 */
function createTimer(totalSeconds, onTick, onTimeout) {
  var remaining = totalSeconds;
  var intervalId = null;
  var running = false;

  function start() {
    if (running) return;
    remaining = totalSeconds;
    running = true;
    intervalId = setInterval(function () {
      remaining--;
      if (onTick) onTick(remaining);
      if (remaining <= 0) {
        stop();
        if (onTimeout) onTimeout();
      }
    }, 1000);
  }

  function pause() {
    if (!running) return;
    running = false;
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function resume() {
    if (running) return;
    running = true;
    intervalId = setInterval(function () {
      remaining--;
      if (onTick) onTick(remaining);
      if (remaining <= 0) {
        stop();
        if (onTimeout) onTimeout();
      }
    }, 1000);
  }

  function stop() {
    running = false;
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function getRemaining() {
    return remaining;
  }

  return {
    start: start,
    pause: pause,
    resume: resume,
    stop: stop,
    getRemaining: getRemaining
  };
}

module.exports = {
  createTimer: createTimer,
  formatTime: formatTime
};
