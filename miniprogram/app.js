// app.js
var stamina = require('./utils/stamina.js');
var levelManager = require('./utils/level-manager.js');

var PROGRESS_KEY = 'puzzle_progress';

App({
  onLaunch: function () {
    this.globalData = {
      stamina: stamina.initStamina(),
      levels: []
    };
    this._initLevels();
  },

  _initLevels: function () {
    try {
      var configData = require('./config/levels.js');
      var result = levelManager.validateConfig(configData);
      if (!result.valid) {
        console.error('关卡配置格式错误:', result.errors);
        return;
      }

      // 从本地存储读取进度
      var saved = null;
      try {
        saved = wx.getStorageSync(PROGRESS_KEY);
      } catch (e) {}

      var levels = configData.levels.map(function (item, idx) {
        var progress = saved && saved[item.level];
        return {
          index: item.level,
          imagePath: item.image,
          imageRatio: item.imageRatio,
          difficulty: item.difficulty,
          difficultyLabel: item.difficultyLabel,
          gridSize: item.gridSize,
          pieceType: item.pieceType,
          timeLimit: item.timeLimit,
          starThresholds: {
            excellentSteps: item.starThresholds.excellentSteps,
            goodSteps: item.starThresholds.goodSteps
          },
          isUnlocked: true, // [调试] 全部解锁，上线改为: progress ? progress.isUnlocked : (idx === 0)
          isCompleted: progress ? progress.isCompleted : false,
          bestStars: progress ? progress.bestStars : 0
        };
      });
      this.globalData.levels = levels;
    } catch (e) {
      console.error('关卡配置加载失败:', e.message);
    }
  },

  /**
   * 保存进度到本地存储
   */
  saveProgress: function () {
    var levels = this.globalData.levels;
    if (!levels) return;
    var data = {};
    for (var i = 0; i < levels.length; i++) {
      var l = levels[i];
      data[l.index] = {
        isUnlocked: l.isUnlocked,
        isCompleted: l.isCompleted,
        bestStars: l.bestStars
      };
    }
    try {
      wx.setStorageSync(PROGRESS_KEY, data);
    } catch (e) {}
  }
});
