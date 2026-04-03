var gameEngine = require('../../utils/game-engine.js');
var timerUtil = require('../../utils/timer.js');
var starRating = require('../../utils/star-rating.js');

Page({
  data: {
    timeDisplay: '0:00',
    steps: 0,
    boardWidth: 0,
    boardHeight: 0,
    pieceWidth: 0,
    pieceHeight: 0,
    pieces: [],        // 用于渲染的拼图块数组
    gridSize: 3,
    imagePath: '',
    isTimerWarning: false,
    showFailure: false,
    showPreview: false,
    previewCountdown: 3,
    previewImagePath: '',
    showThumbnail: false,
    thumbnailBlurred: true,
    showBigPreview: false,
    gameReady: false
  },

  _levelConfig: null,
  _gameState: null,
  _timer: null,
  _previewTimer: null,
  _bigPreviewTimer: null,
  _draggingId: -1,
  _touchStartX: 0,
  _touchStartY: 0,
  _pieceStartX: 0,
  _pieceStartY: 0,
  _dragOriginalPos: null,
  _designWidth: 750,
  _designHeight: 750,
  _scaleFactor: 1,
  _boardRect: null,
  _boardRectConfirmed: false,
  _timerStarted: false,

  onLoad: function (options) {
    var levelIndex = parseInt(options.level, 10) || 1;
    this._initLevel(levelIndex);
  },

  onUnload: function () {
    if (this._timer) this._timer.stop();
    if (this._previewTimer) clearTimeout(this._previewTimer);
    if (this._bigPreviewTimer) clearTimeout(this._bigPreviewTimer);
  },

  _initLevel: function (levelIndex) {
    var app = getApp();
    var levels = (app.globalData && app.globalData.levels) || [];
    var config = null;
    for (var i = 0; i < levels.length; i++) {
      if (levels[i].index === levelIndex) { config = levels[i]; break; }
    }
    if (!config) {
      wx.showToast({ title: '关卡数据加载失败', icon: 'none' });
      return;
    }
    this._levelConfig = config;

    var imgPath = config.imagePath;
    var self = this;

    // cloud:// 路径需要转成临时 http 链接（background-image 不支持 cloud://）
    if (imgPath.indexOf('cloud://') === 0) {
      console.log('[Cloud] converting:', imgPath);
      wx.cloud.getTempFileURL({
        fileList: [imgPath],
        success: function (res) {
          console.log('[Cloud] getTempFileURL result:', JSON.stringify(res));
          if (res.fileList && res.fileList[0] && res.fileList[0].tempFileURL) {
            self._setupGame(res.fileList[0].tempFileURL);
          } else {
            var localPath = '/images/puzzles/level' + config.index + '.jpg';
            self._setupGame(localPath);
          }
        },
        fail: function (err) {
          console.error('[Cloud] getTempFileURL fail:', err);
          var localPath = '/images/puzzles/level' + config.index + '.jpg';
          self._setupGame(localPath);
        }
      });
    } else {
      if (imgPath.charAt(0) !== '/') imgPath = '/' + imgPath;
      this._setupGame(imgPath);
    }
  },

  _setupGame: function (imgPath) {
    var config = this._levelConfig;

    this.setData({
      timeDisplay: timerUtil.formatTime(config.timeLimit),
      previewImagePath: imgPath,
      gridSize: config.gridSize,
      imagePath: imgPath,
      steps: 0,
      isTimerWarning: false,
      gameReady: false
    });

    var self = this;
    this._timer = timerUtil.createTimer(
      config.timeLimit,
      function (remaining) {
        self.setData({
          timeDisplay: timerUtil.formatTime(remaining),
          isTimerWarning: remaining < 10
        });
      },
      function () { self._onTimeUp(); }
    );

    this._startPreview();
  },

  /** 用 wx.getImageInfo 获取图片尺寸，初始化游戏 */
  _initGame: function () {
    var self = this;
    var config = this._levelConfig;
    wx.getImageInfo({
      src: this.data.imagePath,
      success: function (res) {
        var imgW = res.width;
        var imgH = res.height;
        var winInfo = wx.getWindowInfo();
        var screenW = winInfo.windowWidth;
        var boardW = screenW;
        var boardH = Math.round(boardW * imgH / imgW);

        self._designWidth = imgW;
        self._designHeight = imgH;
        self._scaleFactor = boardW / imgW;

        var gridSize = config.gridSize;
        var pieceW = Math.floor(boardW / gridSize);
        var pieceH = Math.floor(boardH / gridSize);

        var difficultyConfig = {
          levelIndex: config.index,
          difficulty: config.difficulty,
          gridSize: gridSize,
          pieceType: 'regular',
          timeLimit: config.timeLimit,
          imageRatio: 'auto',
          _imgWidth: imgW,
          _imgHeight: imgH,
          starThresholds: config.starThresholds
        };

        self._gameState = gameEngine.initGame(config.imagePath, difficultyConfig);

        // 构建渲染用的 pieces 数组
        var renderPieces = self._buildRenderPieces(self._gameState.pieces, pieceW, pieceH, gridSize, imgW, imgH);

        self.setData({
          boardWidth: boardW,
          boardHeight: boardH,
          pieceWidth: pieceW,
          pieceHeight: pieceH,
          pieces: renderPieces,
          gameReady: true
        });

        if (self._timer && !self._timerStarted) {
          self._timerStarted = true;
          self._timer.start();
        }
      },
      fail: function () {
        wx.showToast({ title: '图片加载失败', icon: 'none' });
      }
    });
  },

  /** 将 gameState.pieces 转为渲染数据 */
  _buildRenderPieces: function (pieces, pieceW, pieceH, gridSize, imgW, imgH) {
    var scale = this._scaleFactor;
    return pieces.map(function (p) {
      // 图片裁剪：background-position 用负值偏移
      var bgX = -(p.correctCol * pieceW);
      var bgY = -(p.correctRow * pieceH);
      return {
        id: p.id,
        left: Math.round(p.currentX * scale),
        top: Math.round(p.currentY * scale),
        width: pieceW,
        height: pieceH,
        bgX: bgX,
        bgY: bgY,
        isPlaced: p.isPlaced,
        tx: 0,
        ty: 0,
        dragging: false
      };
    });
  },

  /** 同步 gameState 到渲染数据 */
  _syncRender: function () {
    if (!this._gameState) return;
    var pieces = this._gameState.pieces;
    var pw = this.data.pieceWidth;
    var ph = this.data.pieceHeight;
    var scale = this._scaleFactor;
    var renderPieces = pieces.map(function (p) {
      var bgX = -(p.correctCol * pw);
      var bgY = -(p.correctRow * ph);
      return {
        id: p.id,
        left: Math.round(p.currentX * scale),
        top: Math.round(p.currentY * scale),
        width: pw,
        height: ph,
        bgX: bgX,
        bgY: bgY,
        isPlaced: p.isPlaced,
        tx: 0,
        ty: 0,
        dragging: false
      };
    });
    this.setData({ pieces: renderPieces });
  },

  /** 触摸开始 */
  onPieceTouchStart: function (e) {
    if (!this._gameState || this._gameState.isCompleted) return;
    if (this.data.showFailure || this.data.showBigPreview) return;
    if (!e.touches || !e.touches.length) return;

    var id = e.currentTarget.dataset.id;
    var touch = e.touches[0];

    if (!this._boardRectConfirmed) {
      var self = this;
      wx.createSelectorQuery().in(this)
        .select('.puzzle-board')
        .boundingClientRect(function (rect) {
          if (rect) self._boardRect = { left: rect.left, top: rect.top };
          self._boardRectConfirmed = true;
          self._doStart(id, touch);
        }).exec();
      return;
    }
    this._doStart(id, touch);
  },

  _doStart: function (id, touch) {
    var piece = null;
    var pieces = this._gameState.pieces;
    for (var i = 0; i < pieces.length; i++) {
      if (pieces[i].id === id) { piece = pieces[i]; break; }
    }
    if (!piece) return;

    var coords = this._touchToDesign(touch);
    this._draggingId = id;
    this._touchStartX = coords.x;
    this._touchStartY = coords.y;
    this._pieceStartX = piece.currentX;
    this._pieceStartY = piece.currentY;
    this._dragOriginalPos = { x: piece.currentX, y: piece.currentY };

    // 标记拖拽中的块（去掉 transition，提升层级）
    var idx = this._findPieceIndex(id);
    if (idx >= 0) {
      this.setData({
        ['pieces[' + idx + '].dragging']: true
      });
    }
  },

  _touchToDesign: function (touch) {
    var rect = this._boardRect || { left: 0, top: 0 };
    var bx = touch.clientX - rect.left;
    var by = touch.clientY - rect.top;
    return { x: bx / this._scaleFactor, y: by / this._scaleFactor };
  },

  _findPieceIndex: function (id) {
    var dataPieces = this.data.pieces;
    for (var j = 0; j < dataPieces.length; j++) {
      if (dataPieces[j].id === id) return j;
    }
    return -1;
  },

  /** 触摸移动 — 用 transform 偏移，不频繁 setData */
  onPieceTouchMove: function (e) {
    if (this._draggingId < 0) return;
    if (!e.touches || !e.touches.length) return;

    var touch = e.touches[0];
    var coords = this._touchToDesign(touch);
    var dx = coords.x - this._touchStartX;
    var dy = coords.y - this._touchStartY;
    var scale = this._scaleFactor;

    // 更新 gameState 中的坐标
    var pieces = this._gameState.pieces;
    for (var i = 0; i < pieces.length; i++) {
      if (pieces[i].id === this._draggingId) {
        pieces[i].currentX = this._pieceStartX + dx;
        pieces[i].currentY = this._pieceStartY + dy;
        break;
      }
    }

    // 用 transform 移动，比更新 left/top 快得多
    var idx = this._findPieceIndex(this._draggingId);
    if (idx >= 0) {
      var tx = Math.round(dx * scale);
      var ty = Math.round(dy * scale);
      this.setData({
        ['pieces[' + idx + '].tx']: tx,
        ['pieces[' + idx + '].ty']: ty
      });
    }
  },

  /** 触摸结束 */
  onPieceTouchEnd: function (e) {
    if (this._draggingId < 0 || !this._gameState) return;

    var piece = null;
    var pieces = this._gameState.pieces;
    for (var i = 0; i < pieces.length; i++) {
      if (pieces[i].id === this._draggingId) { piece = pieces[i]; break; }
    }
    if (!piece) { this._draggingId = -1; return; }

    // 记录拖拽块松手时的位置
    var dropX = piece.currentX;
    var dropY = piece.currentY;

    piece._swapX = this._dragOriginalPos.x;
    piece._swapY = this._dragOriginalPos.y;

    var result = gameEngine.handleDrop(this._gameState, this._draggingId, { x: dropX, y: dropY });

    delete piece._swapX;
    delete piece._swapY;

    this._gameState.steps = result.steps;
    var dragId = this._draggingId;
    this._draggingId = -1;
    this._dragOriginalPos = null;

    var scale = this._scaleFactor;
    var self = this;

    // 收集有动画的块（有 _animFromX 标记的）
    var animIds = {};
    pieces.forEach(function (p) {
      if (p._animFromX !== undefined) {
        animIds[p.id] = { fromX: p._animFromX, fromY: p._animFromY };
        delete p._animFromX;
        delete p._animFromY;
      }
    });

    // 第一步：把有动画的块瞬间移到起点，拖拽块清除 transform
    var update1 = { steps: result.steps };
    var dataPieces = this.data.pieces;
    for (var i = 0; i < dataPieces.length; i++) {
      var dp = dataPieces[i];
      if (animIds[dp.id]) {
        // 这个块需要动画，先跳到起点
        update1['pieces[' + i + '].left'] = Math.round(animIds[dp.id].fromX * scale);
        update1['pieces[' + i + '].top'] = Math.round(animIds[dp.id].fromY * scale);
        update1['pieces[' + i + '].tx'] = 0;
        update1['pieces[' + i + '].ty'] = 0;
        update1['pieces[' + i + '].dragging'] = true;
      } else if (dp.id === dragId) {
        // 拖拽块没有交换目标，清除 transform
        update1['pieces[' + i + '].tx'] = 0;
        update1['pieces[' + i + '].ty'] = 0;
        update1['pieces[' + i + '].dragging'] = true;
      }
    }
    this.setData(update1);

    // 第二步：下一帧开启 transition，动画到最终位置
    setTimeout(function () {
      var update2 = {};
      for (var i = 0; i < dataPieces.length; i++) {
        var dp = dataPieces[i];
        // 找到对应的 gameState piece
        var gp = null;
        for (var j = 0; j < pieces.length; j++) {
          if (pieces[j].id === dp.id) { gp = pieces[j]; break; }
        }
        if (!gp) continue;

        if (animIds[dp.id] || dp.id === dragId) {
          update2['pieces[' + i + '].left'] = Math.round(gp.currentX * scale);
          update2['pieces[' + i + '].top'] = Math.round(gp.currentY * scale);
          update2['pieces[' + i + '].dragging'] = false;
          update2['pieces[' + i + '].isPlaced'] = gp.isPlaced;
        }
      }
      self.setData(update2);

      if (gameEngine.checkCompletion(self._gameState)) {
        self._gameState.isCompleted = true;
        setTimeout(function () { self._onGameComplete(); }, 200);
      }
    }, 20);
  },

  /** 预览 */
  _startPreview: function () {
    var self = this;
    this.setData({
      showPreview: true,
      previewCountdown: 3,
      showThumbnail: false,
      showBigPreview: false
    });
    var countdown = 3;
    function tick() {
      countdown--;
      if (countdown > 0) {
        self.setData({ previewCountdown: countdown });
        self._previewTimer = setTimeout(tick, 1000);
      } else {
        self._endPreview();
      }
    }
    self._previewTimer = setTimeout(tick, 1000);
  },

  _endPreview: function () {
    this.setData({
      showPreview: false,
      showThumbnail: true,
      thumbnailBlurred: true
    });
    this._initGame();
  },

  /** 缩略图点击 → 大图预览 */
  onThumbnailTap: function () {
    if (this.data.showBigPreview) return;
    if (this._timer) this._timer.pause();
    this.setData({ showBigPreview: true });
    var self = this;
    this._bigPreviewTimer = setTimeout(function () {
      self._closeBigPreview();
    }, 3000);
  },

  onCloseBigPreview: function () { this._closeBigPreview(); },

  _closeBigPreview: function () {
    if (this._bigPreviewTimer) { clearTimeout(this._bigPreviewTimer); this._bigPreviewTimer = null; }
    this.setData({ showBigPreview: false });
    if (this._timer) this._timer.resume();
  },

  _onGameComplete: function () {
    if (this._timer) this._timer.stop();
    var config = this._levelConfig;
    var remaining = this._timer ? this._timer.getRemaining() : 0;
    var steps = this._gameState ? this._gameState.steps : 0;
    var stars = starRating.calculateStars(remaining, config.timeLimit, steps, config);
    wx.redirectTo({
      url: '/pages/result/index?level=' + config.index + '&stars=' + stars + '&time=' + remaining + '&steps=' + steps
    });
  },

  _onTimeUp: function () {
    if (this._timer) this._timer.stop();
    this.setData({ showFailure: true });
  },

  onFailureBack: function () { wx.navigateBack({ delta: 1 }); },

  onHide: function () {
    if (this._timer && !this.data.showFailure) this._timer.pause();
  },

  onShow: function () {},

  preventMove: function () {}
});
