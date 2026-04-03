var levelManager = require('../../utils/level-manager.js');
var shareUtil = require('../../utils/share.js');
var timerUtil = require('../../utils/timer.js');

Page({
  data: {
    level: 0,
    stars: 0,
    starsArray: [],
    time: 0,
    timeDisplay: '0:00',
    steps: 0,
    isLastLevel: false
  },

  onLoad: function (options) {
    var level = parseInt(options.level, 10) || 1;
    var stars = parseInt(options.stars, 10) || 1;
    var time = parseInt(options.time, 10) || 0;
    var steps = parseInt(options.steps, 10) || 0;

    // Build stars array for display (3 items: filled or empty)
    var starsArray = [];
    for (var i = 1; i <= 3; i++) {
      starsArray.push({ filled: i <= stars });
    }

    var timeDisplay = timerUtil.formatTime(time);

    // Check if this is the last level
    var app = getApp();
    var levels = (app.globalData && app.globalData.levels) || [];
    var isLastLevel = levels.length > 0 && level >= levels.length;

    // Update globalData: record result and unlock next level
    if (levels.length > 0) {
      var levelIndex = level - 1; // 0-based index
      app.globalData.levels = levelManager.recordResult(levels, levelIndex, stars);
      if (!isLastLevel) {
        app.globalData.levels = levelManager.unlockNextLevel(app.globalData.levels, level);
      }
      // 持久化进度
      app.saveProgress();
    }

    this.setData({
      level: level,
      stars: stars,
      starsArray: starsArray,
      time: time,
      timeDisplay: timeDisplay,
      steps: steps,
      isLastLevel: isLastLevel
    });
  },

  /**
   * 重玩本关
   */
  onReplay: function () {
    wx.redirectTo({
      url: '/pages/game/index?level=' + this.data.level
    });
  },

  /**
   * 返回关卡选择
   */
  onBackToLevels: function () {
    wx.redirectTo({
      url: '/pages/level-select/index'
    });
  },

  /**
   * 获取分享数据
   */
  _getShareData: function () {
    var app = getApp();
    var levels = (app.globalData && app.globalData.levels) || [];
    var levelData = levels[this.data.level - 1];
    var thumbnailPath = levelData ? levelData.imagePath : '';

    return {
      levelIndex: this.data.level,
      stars: this.data.stars,
      remainingTime: this.data.time,
      steps: this.data.steps,
      thumbnailPath: thumbnailPath
    };
  },

  /**
   * 分享给好友（微信原生分享）
   */
  onShareAppMessage: function () {
    try {
      var config = shareUtil.getShareFriendConfig(this._getShareData());
      return config;
    } catch (e) {
      wx.showToast({
        title: '分享失败，请重试',
        icon: 'none',
        duration: 2000
      });
      return {};
    }
  },

  /**
   * 分享到朋友圈（微信原生生命周期，定义后自动在分享菜单中启用"分享到朋友圈"选项）
   */
  onShareTimeline: function () {
    try {
      var config = shareUtil.getShareTimelineConfig(this._getShareData());
      return config;
    } catch (e) {
      wx.showToast({
        title: '分享失败，请重试',
        icon: 'none',
        duration: 2000
      });
      return {};
    }
  },

  /**
   * 点击"分享到朋友圈"按钮的引导提示
   * 朋友圈分享需通过右上角菜单触发，此处给出引导
   */
  onTimelineShareTap: function () {
    wx.showToast({
      title: '请点击右上角"..."，选择"分享到朋友圈"',
      icon: 'none',
      duration: 3000
    });
  }
});
