// app.js
var stamina = require('./utils/stamina.js');
var levelManager = require('./utils/level-manager.js');

var CLOUD_ENV = 'cloud1-6gg9r2gba4207d61';
var PROGRESS_KEY = 'puzzle_progress';

App({
  onLaunch: function () {
    this.globalData = {
      stamina: stamina.initStamina(),
      levels: [],
      cloudReady: false
    };

    // 初始化云环境
    if (wx.cloud) {
      wx.cloud.init({ env: CLOUD_ENV, traceUser: true });
      this.globalData.cloudReady = true;
    }

    // 加载关卡数据（优先本地缓存，没有才拉云端）
    this._loadLevels();
  },

  _loadLevels: function () {
    var self = this;

    // 1. 先尝试本地缓存
    var cached = null;
    try { cached = wx.getStorageSync('levels_cache'); } catch (e) {}

    if (cached && cached.length > 0) {
      this._applyLevels(cached);
      // 后台静默检查云端是否有更新
      this._checkCloudUpdate();
      return;
    }

    // 2. 没有缓存，从云端拉取
    if (this.globalData.cloudReady) {
      var db = wx.cloud.database();
      db.collection('levels').orderBy('level', 'asc').get({
        success: function (res) {
          if (res.data && res.data.length > 0) {
            self._saveLevelsCache(res.data);
            self._applyLevels(res.data);
          } else {
            self._loadLocalLevels();
          }
        },
        fail: function () {
          self._loadLocalLevels();
        }
      });
    } else {
      this._loadLocalLevels();
    }
  },

  /** 后台静默检查云端更新（不阻塞游戏） */
  _checkCloudUpdate: function () {
    if (!this.globalData.cloudReady) return;
    var self = this;
    var db = wx.cloud.database();
    db.collection('levels').count({
      success: function (res) {
        var cached = null;
        try { cached = wx.getStorageSync('levels_cache'); } catch (e) {}
        var cachedCount = cached ? cached.length : 0;
        // 数量变了说明有更新，重新拉取
        if (res.total !== cachedCount) {
          db.collection('levels').orderBy('level', 'asc').get({
            success: function (res2) {
              if (res2.data && res2.data.length > 0) {
                self._saveLevelsCache(res2.data);
                // 下次启动生效，不打断当前游戏
              }
            }
          });
        }
      }
    });
  },

  /** 缓存关卡数据到本地 */
  _saveLevelsCache: function (data) {
    try { wx.setStorageSync('levels_cache', data); } catch (e) {}
  },

  /** 从本地配置加载（兜底） */
  _loadLocalLevels: function () {
    try {
      var configData = require('./config/levels.js');
      var result = levelManager.validateConfig(configData);
      if (!result.valid) return;
      this._applyLevels(configData.levels);
    } catch (e) {
      console.error('关卡配置加载失败:', e.message);
    }
  },

  /** 应用关卡数据（云端或本地格式统一处理） */
  _applyLevels: function (levelsData) {
    var saved = null;
    try { saved = wx.getStorageSync(PROGRESS_KEY); } catch (e) {}

    var levels = levelsData.map(function (item, idx) {
      var levelNum = item.level;
      var progress = saved && saved[levelNum];
      return {
        index: levelNum,
        imagePath: item.image,
        imageRatio: item.imageRatio || 'auto',
        difficulty: item.difficulty,
        difficultyLabel: item.difficultyLabel,
        gridSize: item.gridSize,
        pieceType: item.pieceType || 'regular',
        timeLimit: item.timeLimit,
        starThresholds: item.starThresholds,
        isUnlocked: true, // [调试] 全部解锁，上线改为: progress ? progress.isUnlocked : (idx === 0)
        isCompleted: progress ? progress.isCompleted : false,
        bestStars: progress ? progress.bestStars : 0
      };
    });
    this.globalData.levels = levels;

    // 通知已打开的页面刷新
    if (this._onLevelsReady) this._onLevelsReady();
  },

  /** 保存进度到本地存储 */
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
    try { wx.setStorageSync(PROGRESS_KEY, data); } catch (e) {}
  }
});
