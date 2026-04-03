var gameEngine = require('../../utils/game-engine.js');
var timerUtil = require('../../utils/timer.js');
var starRating = require('../../utils/star-rating.js');

Page({
  data: {
    timeDisplay: '0:00',
    steps: 0,
    canvasWidth: 0,
    canvasHeight: 0,
    isTimerWarning: false,
    isPaused: false,
    showFailure: false,
    // 预览相关
    showPreview: false,
    previewCountdown: 3,
    previewImagePath: '',
    showThumbnail: false,
    thumbnailBlurred: true,
    thumbnailAnimating: false,
    showBigPreview: false
  },

  /** @type {object|null} 当前关卡配置 (LevelData) */
  _levelConfig: null,
  /** @type {object|null} 游戏状态 (GameState) */
  _gameState: null,
  /** @type {object|null} 计时器实例 */
  _timer: null,
  /** @type {object|null} Canvas 2D 上下文 */
  _ctx: null,
  /** @type {object|null} Canvas 节点 */
  _canvas: null,
  /** @type {number|null} 预览倒计时定时器 */
  _previewTimer: null,
  /** @type {number|null} 缩略图遮罩恢复定时器 */
  _thumbnailTimer: null,

  /** @type {object|null} 当前拖拽的拼图块 */
  _draggingPiece: null,
  /** @type {number} 触摸点到拼图块原点的X偏移 */
  _dragOffsetX: 0,
  /** @type {number} 触摸点到拼图块原点的Y偏移 */
  _dragOffsetY: 0,
  /** @type {object|null} 拖拽前的原始位置 */
  _dragOriginalPos: null,
  /** @type {object|null} 加载的原图 Image 对象 */
  _originalImage: null,
  /** @type {number} 设计坐标到Canvas像素的缩放因子 */
  _scaleFactor: 1,
  /** @type {{left: number, top: number}|null} Canvas 在页面中的位置 */
  _canvasRect: null,

  onLoad: function (options) {
    var levelIndex = parseInt(options.level, 10) || 1;
    this._initLevel(levelIndex);
  },

  onUnload: function () {
    if (this._timer) {
      this._timer.stop();
    }
    if (this._previewTimer) {
      clearTimeout(this._previewTimer);
      this._previewTimer = null;
    }
    if (this._thumbnailTimer) {
      clearTimeout(this._thumbnailTimer);
      this._thumbnailTimer = null;
    }
    if (this._bigPreviewTimer) {
      clearTimeout(this._bigPreviewTimer);
      this._bigPreviewTimer = null;
    }
    this._canvasInited = false;
    this._imageLoaded = false;
    this._canvasRectConfirmed = false;
  },

  /**
   * 根据关卡序号初始化关卡数据、Canvas 尺寸和游戏状态
   */
  _initLevel: function (levelIndex) {
    var app = getApp();
    var levels = (app.globalData && app.globalData.levels) || [];

    // 查找对应关卡配置
    var config = null;
    for (var i = 0; i < levels.length; i++) {
      if (levels[i].index === levelIndex) {
        config = levels[i];
        break;
      }
    }

    if (!config) {
      wx.showToast({ title: '关卡数据加载失败', icon: 'none' });
      return;
    }

    this._levelConfig = config;

    var sysInfo = wx.getWindowInfo();
    var screenWidth = sysInfo.windowWidth;

    this.setData({
      canvasWidth: screenWidth,
      canvasHeight: screenWidth,
      timeDisplay: timerUtil.formatTime(config.timeLimit),
      steps: 0,
      isTimerWarning: false
    });

    // 创建计时器
    var self = this;
    this._timer = timerUtil.createTimer(
      config.timeLimit,
      function onTick(remaining) {
        self.setData({
          timeDisplay: timerUtil.formatTime(remaining),
          isTimerWarning: remaining < 10
        });
      },
      function onTimeout() {
        self._onTimeUp();
      }
    );

    // 先启动预览，预览结束后再初始化 Canvas
    this._startPreview();
  },

  /**
   * 获取 Canvas 节点并初始化 2D 上下文
   */
  _initCanvas: function () {
    if (this._canvasInited) return;
    this._canvasInited = true;

    var self = this;
    setTimeout(function () {
      var query = wx.createSelectorQuery().in(self);
      query.select('#puzzleCanvas')
        .fields({ node: true, size: true, rect: true })
        .exec(function (res) {
          if (!res || !res[0] || !res[0].node) {
            self._canvasInited = false;
            return;
          }

          var canvas = res[0].node;
          self._canvas = canvas;

          self._canvasRect = {
            left: res[0].left || 0,
            top: res[0].top || 0
          };

          self._loadImage();
        });
    }, 50);
  },

  /**
   * 加载拼图原图到 Canvas Image 对象，自动检测尺寸并初始化游戏
   */
  _loadImage: function () {
    if (this._imageLoaded) return;
    this._imageLoaded = true;

    var self = this;
    var canvas = this._canvas;
    var config = this._levelConfig;
    if (!canvas || !config) return;

    var img = canvas.createImage();
    img.onload = function () {
      var imgWidth = img.width;
      var imgHeight = img.height;

      var winInfo = wx.getWindowInfo();
      var screenWidth = winInfo.windowWidth;
      var canvasWidth = screenWidth;
      var canvasHeight = Math.round(canvasWidth * imgHeight / imgWidth);
      var dpr = winInfo.pixelRatio;

      self._designWidth = imgWidth;
      self._designHeight = imgHeight;
      self._scaleFactor = canvasWidth / imgWidth;

      self.setData({
        canvasWidth: canvasWidth,
        canvasHeight: canvasHeight
      });

      canvas.width = canvasWidth * dpr;
      canvas.height = canvasHeight * dpr;
      var ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      self._ctx = ctx;

      // 只在首次加载时初始化游戏状态
      if (!self._gameState) {
        var difficultyConfig = {
          levelIndex: config.index,
          difficulty: config.difficulty,
          difficultyLabel: config.difficultyLabel,
          gridSize: config.gridSize,
          pieceType: config.pieceType,
          timeLimit: config.timeLimit,
          imageRatio: 'auto',
          _imgWidth: imgWidth,
          _imgHeight: imgHeight,
          starThresholds: config.starThresholds
        };
        self._gameState = gameEngine.initGame(config.imagePath, difficultyConfig);
      }

      self._originalImage = img;
      self._renderPieces();

      // 首次才启动计时器
      if (self._timer && !self._timerStarted) {
        self._timerStarted = true;
        self._timer.start();
      }
    };
    img.onerror = function () {
      self._drawPlaceholder();
    };
    var src = config.imagePath;
    if (src.charAt(0) !== '/') {
      src = '/' + src;
    }
    img.src = src;
  },

  /**
   * 渲染所有拼图块到 Canvas
   * 清空画布，绘制背景网格线，然后绘制每个拼图块的对应图片区域
   * 当前拖拽的拼图块最后绘制（在最上层）
   */
  _renderPieces: function () {
    var ctx = this._ctx;
    if (!ctx) return;

    var w = this.data.canvasWidth;
    var h = this.data.canvasHeight;
    var config = this._levelConfig;
    var state = this._gameState;
    if (!config || !state) return;

    var gridSize = config.gridSize;
    var scale = this._scaleFactor;
    var img = this._originalImage;

    // 设计坐标系中的画布尺寸（使用实际图片尺寸）
    var designWidth = this._designWidth || 750;
    var designHeight = this._designHeight || 750;
    var pieceDesignW = designWidth / gridSize;
    var pieceDesignH = designHeight / gridSize;

    // 清空画布
    ctx.clearRect(0, 0, w, h);

    // 绘制背景
    ctx.fillStyle = '#ecf0f1';
    ctx.fillRect(0, 0, w, h);

    // 绘制网格线作为引导（仅规则模式）
    if (config.pieceType === 'regular') {
      this._drawGridLines(ctx, w, h, gridSize);
    }

    // 分离拖拽中的块和其他块
    var pieces = state.pieces;
    var draggingPiece = this._draggingPiece;
    var self = this;

    // 先绘制非拖拽的块
    for (var i = 0; i < pieces.length; i++) {
      if (draggingPiece && pieces[i].id === draggingPiece.id) continue;
      self._drawPiece(ctx, pieces[i], img, pieceDesignW, pieceDesignH, designWidth, designHeight, scale);
    }

    // 最后绘制拖拽中的块（在最上层）
    if (draggingPiece) {
      this._drawPiece(ctx, draggingPiece, img, pieceDesignW, pieceDesignH, designWidth, designHeight, scale);
    }
  },

  /**
   * 绘制网格引导线
   */
  _drawGridLines: function (ctx, w, h, gridSize) {
    var cellW = w / gridSize;
    var cellH = h / gridSize;

    ctx.strokeStyle = 'rgba(189, 195, 199, 0.5)';
    ctx.lineWidth = 1;

    for (var i = 0; i <= gridSize; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellW, 0);
      ctx.lineTo(i * cellW, h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * cellH);
      ctx.lineTo(w, i * cellH);
      ctx.stroke();
    }
  },

  /**
   * 绘制单个拼图块
   * 对于规则块：使用 drawImage 的源矩形裁剪绘制
   * 对于不规则块：使用 clipPath 命令裁剪后绘制
   */
  _drawPiece: function (ctx, piece, img, pieceDesignW, pieceDesignH, designWidth, designHeight, scale) {
    if (!img) return;

    // 源图片中该块对应的区域（基于正确位置）
    var srcX = piece.correctCol * pieceDesignW;
    var srcY = piece.correctRow * pieceDesignH;
    var srcW = pieceDesignW;
    var srcH = pieceDesignH;

    // 目标位置（当前位置，从设计坐标转换为Canvas像素）
    var destX = piece.currentX * scale;
    var destY = piece.currentY * scale;
    var destW = pieceDesignW * scale;
    var destH = pieceDesignH * scale;

    if (piece.type === 'irregular' && piece.clipPath && piece.clipPath.length > 0) {
      // 不规则块：使用 clipPath 裁剪
      this._drawIrregularPiece(ctx, piece, img, designWidth, designHeight, scale);
    } else {
      // 规则块：直接绘制矩形区域
      ctx.save();

      // 绘制拼图块边框（轻微阴影效果）
      ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;

      // 图片源坐标需要映射到实际图片像素
      // 原图尺寸为 designWidth x designHeight（设计坐标），图片实际像素可能不同
      var imgScaleX = img.width / designWidth;
      var imgScaleY = img.height / designHeight;

      ctx.drawImage(
        img,
        srcX * imgScaleX, srcY * imgScaleY,
        srcW * imgScaleX, srcH * imgScaleY,
        destX, destY,
        destW, destH
      );

      // 绘制块边框
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(destX, destY, destW, destH);

      ctx.restore();
    }
  },

  /**
   * 绘制不规则拼图块（使用 clipPath 裁剪）
   */
  _drawIrregularPiece: function (ctx, piece, img, designWidth, designHeight, scale) {
    var commands = piece.clipPath;
    if (!commands || commands.length === 0) return;

    // 计算 clipPath 的包围盒（设计坐标）
    var bounds = this._getClipPathBounds(commands);

    // 当前位置偏移量（设计坐标）：piece.currentX/Y 是块的当前位置
    // clipPath 中的坐标是基于原始网格位置的绝对坐标
    // 需要计算偏移量：当前位置 - 原始位置
    var gridSize = this._levelConfig.gridSize;
    var pieceDesignW = designWidth / gridSize;
    var pieceDesignH = designHeight / gridSize;
    var originalX = piece.correctCol * pieceDesignW;
    var originalY = piece.correctRow * pieceDesignH;
    var offsetX = (piece.currentX - originalX) * scale;
    var offsetY = (piece.currentY - originalY) * scale;

    ctx.save();

    // 平移到偏移位置
    ctx.translate(offsetX, offsetY);

    // 构建裁剪路径（设计坐标 * scale）
    ctx.beginPath();
    for (var i = 0; i < commands.length; i++) {
      var cmd = commands[i];
      switch (cmd.type) {
        case 'moveTo':
          ctx.moveTo(cmd.x * scale, cmd.y * scale);
          break;
        case 'lineTo':
          ctx.lineTo(cmd.x * scale, cmd.y * scale);
          break;
        case 'bezierCurveTo':
          ctx.bezierCurveTo(
            cmd.cp1x * scale, cmd.cp1y * scale,
            cmd.cp2x * scale, cmd.cp2y * scale,
            cmd.x * scale, cmd.y * scale
          );
          break;
      }
    }
    ctx.closePath();
    ctx.clip();

    // 绘制整张图片（裁剪后只显示该块区域）
    var imgScaleX = img.width / designWidth;
    var imgScaleY = img.height / designHeight;

    ctx.drawImage(
      img,
      0, 0, img.width, img.height,
      0, 0, designWidth * scale, designHeight * scale
    );

    // 绘制边框
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  },

  /**
   * 计算 clipPath 命令数组的包围盒
   */
  _getClipPathBounds: function (commands) {
    var minX = Infinity, minY = Infinity;
    var maxX = -Infinity, maxY = -Infinity;

    for (var i = 0; i < commands.length; i++) {
      var cmd = commands[i];
      if (cmd.x !== undefined) {
        if (cmd.x < minX) minX = cmd.x;
        if (cmd.x > maxX) maxX = cmd.x;
      }
      if (cmd.y !== undefined) {
        if (cmd.y < minY) minY = cmd.y;
        if (cmd.y > maxY) maxY = cmd.y;
      }
    }

    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
  },

  /**
   * 将触摸坐标转换为设计坐标
   * touch.x/touch.y 在小程序 canvas 2d 中是页面坐标，需要减去 canvas 在页面中的偏移
   */
  _touchToDesignCoords: function (touch) {
    var rect = this._canvasRect || { left: 0, top: 0 };
    var canvasX = touch.clientX - rect.left;
    var canvasY = touch.clientY - rect.top;

    var scale = this._scaleFactor;
    return {
      x: canvasX / scale,
      y: canvasY / scale
    };
  },

  /**
   * 命中测试：查找触摸点下的拼图块
   * 对于规则块：检查触摸点是否在块的矩形范围内
   * 对于不规则块：使用简化的包围盒检测
   * 返回匹配的拼图块或 null
   */
  _hitTest: function (designX, designY) {
    var state = this._gameState;
    if (!state || !state.pieces) return null;

    var config = this._levelConfig;
    var gridSize = config.gridSize;
    var designWidth = this._designWidth || 750;
    var designHeight = this._designHeight || 750;
    var pieceDesignW = designWidth / gridSize;
    var pieceDesignH = designHeight / gridSize;

    // 从后往前遍历（后绘制的在上层，优先命中）
    for (var i = state.pieces.length - 1; i >= 0; i--) {
      var piece = state.pieces[i];

      if (piece.type === 'irregular' && piece.clipPath && piece.clipPath.length > 0) {
        // 不规则块：使用 clipPath 包围盒 + 偏移
        var bounds = this._getClipPathBounds(piece.clipPath);
        var originalX = piece.correctCol * pieceDesignW;
        var originalY = piece.correctRow * pieceDesignH;
        var offsetX = piece.currentX - originalX;
        var offsetY = piece.currentY - originalY;

        if (designX >= bounds.minX + offsetX && designX <= bounds.maxX + offsetX &&
            designY >= bounds.minY + offsetY && designY <= bounds.maxY + offsetY) {
          return piece;
        }
      } else {
        // 规则块：矩形范围检测
        if (designX >= piece.currentX && designX <= piece.currentX + pieceDesignW &&
            designY >= piece.currentY && designY <= piece.currentY + pieceDesignH) {
          return piece;
        }
      }
    }

    return null;
  },

  /**
   * 触摸开始：查找被触摸的拼图块，开始拖拽
   */
  onTouchStart: function (e) {
    if (!this._gameState || this._gameState.isCompleted) return;
    if (this.data.isPaused || this.data.showFailure) return;
    if (!e.touches || e.touches.length === 0) return;

    // 首次触摸时重新查询 canvas 位置（确保准确）
    if (!this._canvasRectConfirmed) {
      var self = this;
      wx.createSelectorQuery().in(this)
        .select('#puzzleCanvas')
        .boundingClientRect(function (rect) {
          if (rect) {
            self._canvasRect = { left: rect.left, top: rect.top };
          }
          self._canvasRectConfirmed = true;
          self._doTouchStart(e);
        }).exec();
      return;
    }

    this._doTouchStart(e);
  },

  _doTouchStart: function (e) {
    var touch = e.touches[0];
    var coords = this._touchToDesignCoords(touch);
    var piece = this._hitTest(coords.x, coords.y);

    if (!piece) return;

    this._draggingPiece = piece;
    this._touchStartX = coords.x;
    this._touchStartY = coords.y;
    this._pieceStartX = piece.currentX;
    this._pieceStartY = piece.currentY;
    this._dragOriginalPos = {
      x: piece.currentX,
      y: piece.currentY
    };
  },

  /**
   * 触摸移动：更新拖拽中拼图块的位置并重新渲染
   */
  onTouchMove: function (e) {
    if (!this._draggingPiece) return;
    if (!e.touches || e.touches.length === 0) return;

    var touch = e.touches[0];
    var coords = this._touchToDesignCoords(touch);

    var newX = this._pieceStartX + (coords.x - this._touchStartX);
    var newY = this._pieceStartY + (coords.y - this._touchStartY);

    this._draggingPiece.currentX = newX;
    this._draggingPiece.currentY = newY;

    this._syncPiecePosition(this._draggingPiece);
    this._renderPieces();
  },

  /**
   * 触摸结束：调用 gameEngine.handleDrop 判定吸附或回弹
   */
  onTouchEnd: function (e) {
    if (!this._draggingPiece || !this._gameState) return;

    var piece = this._draggingPiece;
    var originalPos = this._dragOriginalPos;

    piece._swapX = originalPos.x;
    piece._swapY = originalPos.y;

    var dropPosition = { x: piece.currentX, y: piece.currentY };
    var result = gameEngine.handleDrop(this._gameState, piece.id, dropPosition);

    delete piece._swapX;
    delete piece._swapY;

    this._gameState.steps = result.steps;
    this.setData({ steps: result.steps });

    // 清除拖拽状态
    this._draggingPiece = null;
    this._dragOriginalPos = null;

    // 收集需要动画的块（从当前渲染位置滑到 handleDrop 设置的最终位置）
    var animations = [];
    var pieces = this._gameState.pieces;
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      // 如果块的渲染位置和最终位置不同，需要动画
      if (p._animFromX !== undefined) {
        animations.push({
          piece: p,
          fromX: p._animFromX,
          fromY: p._animFromY,
          toX: p.currentX,
          toY: p.currentY
        });
        delete p._animFromX;
        delete p._animFromY;
      }
    }

    if (animations.length > 0) {
      this._animateSwap(animations);
    } else {
      this._renderPieces();
      this._checkWin();
    }
  },

  /**
   * 交换动画：多个块同时从起点滑到终点
   */
  _animateSwap: function (animations) {
    var self = this;
    var canvas = this._canvas;
    if (!canvas) return;

    var duration = 150; // 毫秒
    var startTime = null;

    function frame(timestamp) {
      if (!startTime) startTime = timestamp;
      var elapsed = timestamp - startTime;
      var progress = Math.min(elapsed / duration, 1);
      // easeOut 缓动
      var ease = 1 - (1 - progress) * (1 - progress);

      // 更新每个动画块的位置
      for (var i = 0; i < animations.length; i++) {
        var a = animations[i];
        a.piece.currentX = a.fromX + (a.toX - a.fromX) * ease;
        a.piece.currentY = a.fromY + (a.toY - a.fromY) * ease;
      }

      self._renderPieces();

      if (progress < 1) {
        canvas.requestAnimationFrame(frame);
      } else {
        // 动画结束，确保精确到最终位置
        for (var j = 0; j < animations.length; j++) {
          animations[j].piece.currentX = animations[j].toX;
          animations[j].piece.currentY = animations[j].toY;
        }
        self._renderPieces();
        self._checkWin();
      }
    }

    canvas.requestAnimationFrame(frame);
  },

  /**
   * 检查是否通关
   */
  _checkWin: function () {
    if (gameEngine.checkCompletion(this._gameState)) {
      this._gameState.isCompleted = true;
      this._onGameComplete();
    }
  },

  /**
   * 同步拼图块位置到 gameState.pieces 数组
   */
  _syncPiecePosition: function (piece) {
    var pieces = this._gameState.pieces;
    for (var i = 0; i < pieces.length; i++) {
      if (pieces[i].id === piece.id) {
        pieces[i].currentX = piece.currentX;
        pieces[i].currentY = piece.currentY;
        break;
      }
    }
  },

  /**
   * 用 handleDrop 返回的 piece 更新 gameState 中的对应块
   */
  _updatePieceInState: function (updatedPiece) {
    var pieces = this._gameState.pieces;
    for (var i = 0; i < pieces.length; i++) {
      if (pieces[i].id === updatedPiece.id) {
        pieces[i].currentX = updatedPiece.currentX;
        pieces[i].currentY = updatedPiece.currentY;
        pieces[i].isPlaced = updatedPiece.isPlaced;
        break;
      }
    }
  },

  /**
   * 启动原图预览：全屏展示原图 3 秒，显示倒计时 3→2→1
   */
  _startPreview: function () {
    var self = this;
    var imagePath = this._levelConfig ? this._levelConfig.imagePath : '';
    // 确保路径以 / 开头
    if (imagePath && imagePath.charAt(0) !== '/') {
      imagePath = '/' + imagePath;
    }

    this.setData({
      showPreview: true,
      previewCountdown: 3,
      previewImagePath: imagePath,
      showThumbnail: false,
      thumbnailBlurred: true,
      thumbnailAnimating: false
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

  /**
   * 结束预览：隐藏全屏预览，显示右上角缩略图（带缩小动画），启动游戏计时器
   */
  _endPreview: function () {
    var self = this;

    this.setData({
      showPreview: false,
      showThumbnail: true,
      thumbnailBlurred: true,
      thumbnailAnimating: true
    });

    setTimeout(function () {
      self.setData({ thumbnailAnimating: false });
    }, 500);

    // 预览结束后 canvas 节点才存在（wx:if 控制）
    // 需要等 setData 渲染完成后再查询 canvas 节点，用 300ms 确保 DOM 就绪
    setTimeout(function () {
      self._initCanvas();
      // 计时器在 canvas 和图片都加载完后才启动（在 _loadImage 的 onload 里）
    }, 300);
  },

  /**
   * 点击缩略图：临时移除模糊遮罩 2 秒后恢复
   */
  onThumbnailTap: function () {
    if (this.data.showBigPreview) return;

    var self = this;

    // 暂停计时
    if (this._timer) this._timer.pause();

    this.setData({ showBigPreview: true });

    // 3 秒后自动关闭
    this._bigPreviewTimer = setTimeout(function () {
      self._closeBigPreview();
    }, 3000);
  },

  onCloseBigPreview: function () {
    this._closeBigPreview();
  },

  _closeBigPreview: function () {
    if (this._bigPreviewTimer) {
      clearTimeout(this._bigPreviewTimer);
      this._bigPreviewTimer = null;
    }
    this.setData({ showBigPreview: false });

    // canvas 被 wx:if 销毁了，需要重新初始化
    var self = this;
    this._canvasInited = false;
    this._imageLoaded = false;
    setTimeout(function () {
      self._initCanvas();
    }, 100);

    if (this._timer) this._timer.resume();
  },

  /**
   * 绘制占位网格（降级方案，图片加载失败时使用）
   */
  _drawPlaceholder: function () {
    var ctx = this._ctx;
    if (!ctx) return;

    var w = this.data.canvasWidth;
    var h = this.data.canvasHeight;
    var config = this._levelConfig;
    if (!config) return;

    var gridSize = config.gridSize;
    var cellW = w / gridSize;
    var cellH = h / gridSize;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#ecf0f1';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#bdc3c7';
    ctx.lineWidth = 1;

    for (var i = 0; i <= gridSize; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellW, 0);
      ctx.lineTo(i * cellW, h);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * cellH);
      ctx.lineTo(w, i * cellH);
      ctx.stroke();
    }

    ctx.fillStyle = '#95a5a6';
    ctx.font = Math.round(cellW * 0.3) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (var r = 0; r < gridSize; r++) {
      for (var c = 0; c < gridSize; c++) {
        var num = r * gridSize + c + 1;
        ctx.fillText('' + num, c * cellW + cellW / 2, r * cellH + cellH / 2);
      }
    }
  },

  /**
   * 通关处理：停止计时，计算星级，跳转结果页
   */
  _onGameComplete: function () {
    if (this._timer) {
      this._timer.stop();
    }

    var config = this._levelConfig;
    var remaining = this._timer ? this._timer.getRemaining() : 0;
    var steps = this._gameState ? this._gameState.steps : 0;

    var stars = starRating.calculateStars(remaining, config.timeLimit, steps, config);

    wx.redirectTo({
      url: '/pages/result/index?level=' + config.index +
        '&stars=' + stars +
        '&time=' + remaining +
        '&steps=' + steps
    });
  },

  /**
   * 倒计时归零回调：显示失败提示，返回关卡选择页
   */
  _onTimeUp: function () {
    if (this._timer) {
      this._timer.stop();
    }

    this.setData({ showFailure: true });
  },

  /**
   * 失败页面点击返回关卡选择
   */
  onFailureBack: function () {
    wx.navigateBack({ delta: 1 });
  },

  /**
   * 暂停游戏
   */
  onPauseTap: function () {
    if (this.data.isPaused || this.data.showFailure) return;
    if (!this._timer) return;

    this._timer.pause();
    this.setData({ isPaused: true });
  },

  /**
   * 恢复游戏
   */
  onResumeTap: function () {
    if (!this.data.isPaused) return;
    if (!this._timer) return;

    this._timer.resume();
    this.setData({ isPaused: false });
  },

  /**
   * 页面隐藏时暂停计时（如切后台）
   */
  onHide: function () {
    if (this._timer && !this.data.isPaused && !this.data.showFailure) {
      this._timer.pause();
      this.setData({ isPaused: true });
    }
  },

  /**
   * 页面显示时不自动恢复，让玩家手动点击继续
   */
  onShow: function () {
    // 暂停状态保持，玩家需手动点击"继续"恢复
  },

  /**
   * 阻止 canvas 区域的页面滚动
   */
  preventMove: function () {
    // 空函数，配合 catchtouchmove 阻止冒泡和页面滚动
  }
});
