var levelManager = require('../../utils/level-manager.js');
var stamina = require('../../utils/stamina.js');

Page({
  data: {
    levels: [],
    stamina: 0,
    maxStamina: 5,
    configError: false,
    errorMessage: ''
  },

  onShow: function () {
    this._refreshData();

    // 如果云端数据还没加载完，注册回调
    var app = getApp();
    if (!app.globalData.levels || app.globalData.levels.length === 0) {
      var self = this;
      app._onLevelsReady = function () {
        self._refreshData();
        app._onLevelsReady = null;
      };
    }
  },

  /**
   * 从 globalData 刷新关卡和体力数据
   * 如果 globalData 尚未初始化，尝试从配置文件加载
   */
  _refreshData: function () {
    var app = getApp();

    // 确保 globalData 存在
    if (!app.globalData) {
      app.globalData = {};
    }

    // 初始化体力（如果尚未初始化）
    if (!app.globalData.stamina) {
      app.globalData.stamina = stamina.initStamina();
    }

    // 加载关卡数据
    if (!app.globalData.levels || app.globalData.levels.length === 0) {
      this._loadLevelsFromConfig(app);
    } else {
      this.setData({
        levels: app.globalData.levels,
        stamina: app.globalData.stamina.current,
        maxStamina: app.globalData.stamina.max,
        configError: false,
        errorMessage: ''
      });
    }
  },

  /**
   * 从配置文件加载关卡数据并写入 globalData
   */
  _loadLevelsFromConfig: function (app) {
    try {
      var configData = require('../../config/levels.js');
      var result = levelManager.validateConfig(configData);
      if (!result.valid) {
        this.setData({
          configError: true,
          errorMessage: '关卡配置格式错误: ' + result.errors.join('; ')
        });
        return;
      }

      // 转换为运行时 LevelData，仅解锁第一关
      var levels = configData.levels.map(function (item, idx) {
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
          isUnlocked: idx === 0,
          isCompleted: false,
          bestStars: 0
        };
      });

      app.globalData.levels = levels;

      this.setData({
        levels: levels,
        stamina: app.globalData.stamina.current,
        maxStamina: app.globalData.stamina.max,
        configError: false,
        errorMessage: ''
      });
    } catch (e) {
      this.setData({
        configError: true,
        errorMessage: '关卡配置加载失败: ' + e.message
      });
    }
  },

  /**
   * 点击关卡卡片
   */
  onLevelTap: function (e) {
    var idx = e.currentTarget.dataset.index;
    var level = this.data.levels[idx];

    if (!level) return;

    // 未解锁关卡
    if (!level.isUnlocked) {
      wx.showToast({
        title: '需先通过前置关卡',
        icon: 'none',
        duration: 1500
      });
      return;
    }

    var app = getApp();

    // 已通关关卡（重玩）：不扣体力
    if (level.isCompleted) {
      wx.navigateTo({
        url: '/pages/game/index?level=' + level.index
      });
      return;
    }

    // [测试阶段] 跳过体力检查，直接进入关卡
    wx.navigateTo({
      url: '/pages/game/index?level=' + level.index
    });
  }
});
