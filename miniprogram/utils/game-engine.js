/**
 * 游戏引擎模块
 * 负责拼图核心逻辑：初始化、打乱、拖拽判定、通关判定
 */

var puzzleCutter = require('./puzzle-cutter');

/** 吸附阈值（像素） */
var SNAP_THRESHOLD = 30;

/**
 * 根据配置获取画布尺寸（设计坐标）
 * 优先使用实际图片尺寸，否则根据 imageRatio 推断
 * @param {DifficultyConfig} config - 难度配置
 * @returns {{width: number, height: number}}
 */
function getCanvasSize(config) {
  if (config._imgWidth && config._imgHeight) {
    return { width: config._imgWidth, height: config._imgHeight };
  }
  var imageRatio = config.imageRatio || '1:1';
  if (imageRatio === '4:3') {
    return { width: 750, height: 562 };
  }
  return { width: 750, height: 750 };
}

/**
 * 初始化拼图游戏
 * @param {string} imagePath - 原图路径
 * @param {DifficultyConfig} config - 难度配置
 * @returns {GameState}
 */
function initGame(imagePath, config) {
  var canvasSize = getCanvasSize(config);
  var ctx = {
    canvas: { width: canvasSize.width, height: canvasSize.height }
  };

  var pieces;
  if (config.pieceType === 'irregular') {
    pieces = puzzleCutter.cutIrregular(imagePath, config.gridSize, ctx);
  } else {
    pieces = puzzleCutter.cutRegular(imagePath, config.gridSize, ctx);
  }

  var shuffled = shufflePieces(pieces, config.pieceType);

  return {
    levelIndex: config.levelIndex || 1,
    imagePath: imagePath,
    config: config,
    pieces: shuffled,
    steps: 0,
    isCompleted: false,
    isPaused: false
  };
}

/**
 * 打乱拼图块排列（确保可解且不与原排列相同）
 * @param {Array<PuzzlePiece>} pieces - 拼图块数组
 * @param {'regular'|'irregular'} pieceType - 分块类型
 * @returns {Array<PuzzlePiece>} 打乱后的新数组
 */
function shufflePieces(pieces, pieceType) {
  if (!pieces || pieces.length <= 1) {
    return pieces.map(function(p) {
      return Object.assign({}, p);
    });
  }

  // 保存原始位置用于比较
  var originalPositions = pieces.map(function(p) {
    return { x: p.currentX, y: p.currentY };
  });

  var result;
  var maxAttempts = 100;
  var attempt = 0;

  do {
    result = pieces.map(function(p) {
      return Object.assign({}, p, { isPlaced: false });
    });

    if (pieceType === 'irregular') {
      // 不规则块：散落到面板下方的待选区域
      scatterToWaitingArea(result);
    } else {
      // 规则块：Fisher-Yates 交换 currentX/currentY
      fisherYatesShuffle(result);
    }

    attempt++;
  } while (isSameArrangement(result, originalPositions) && attempt < maxAttempts);

  return result;
}

/**
 * Fisher-Yates 洗牌算法，交换拼图块的 currentX/currentY
 * @param {Array<PuzzlePiece>} pieces - 拼图块数组（会被修改）
 */
function fisherYatesShuffle(pieces) {
  for (var i = pieces.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    // 交换 currentX 和 currentY
    var tempX = pieces[i].currentX;
    var tempY = pieces[i].currentY;
    pieces[i].currentX = pieces[j].currentX;
    pieces[i].currentY = pieces[j].currentY;
    pieces[j].currentX = tempX;
    pieces[j].currentY = tempY;
  }
}

/**
 * 将不规则拼图块散落到面板下方的待选区域
 * @param {Array<PuzzlePiece>} pieces - 拼图块数组（会被修改）
 */
function scatterToWaitingArea(pieces) {
  // 待选区域在面板下方，Y 从 800 开始，宽度 750
  var waitingAreaTop = 800;
  var waitingAreaWidth = 750;
  var waitingAreaHeight = 400;

  for (var i = 0; i < pieces.length; i++) {
    pieces[i].currentX = Math.floor(Math.random() * (waitingAreaWidth - 100));
    pieces[i].currentY = waitingAreaTop + Math.floor(Math.random() * (waitingAreaHeight - 100));
  }
}

/**
 * 检查打乱后的排列是否与原始排列相同
 * @param {Array<PuzzlePiece>} pieces - 打乱后的拼图块
 * @param {Array<{x: number, y: number}>} originalPositions - 原始位置
 * @returns {boolean}
 */
function isSameArrangement(pieces, originalPositions) {
  for (var i = 0; i < pieces.length; i++) {
    if (pieces[i].currentX !== originalPositions[i].x ||
        pieces[i].currentY !== originalPositions[i].y) {
      return false;
    }
  }
  return true;
}

/**
 * 处理拼图块拖拽结束
 * @param {GameState} state - 当前游戏状态
 * @param {number} pieceId - 拖拽的拼图块ID
 * @param {Position} dropPosition - 放下位置 {x, y}
 * @returns {DragResult}
 */
function handleDrop(state, pieceId, dropPosition) {
  var piece = null;
  var pieceIndex = -1;

  for (var i = 0; i < state.pieces.length; i++) {
    if (state.pieces[i].id === pieceId) {
      piece = state.pieces[i];
      pieceIndex = i;
      break;
    }
  }

  if (!piece) {
    return { swapped: false, steps: state.steps };
  }

  var canvasSize = getCanvasSize(state.config);
  var gridSize = state.config.gridSize;
  var pieceWidth = canvasSize.width / gridSize;
  var pieceHeight = canvasSize.height / gridSize;

  // 用拖拽块中心点算落在哪个网格
  var centerX = dropPosition.x + pieceWidth / 2;
  var centerY = dropPosition.y + pieceHeight / 2;
  var dropCol = Math.floor(centerX / pieceWidth);
  var dropRow = Math.floor(centerY / pieceHeight);
  dropCol = Math.max(0, Math.min(dropCol, gridSize - 1));
  dropRow = Math.max(0, Math.min(dropRow, gridSize - 1));

  var targetX = dropCol * pieceWidth;
  var targetY = dropRow * pieceHeight;

  var newSteps = state.steps + 1;

  // 找到目标格子里的块
  var targetPiece = null;
  var targetIndex = -1;
  for (var j = 0; j < state.pieces.length; j++) {
    if (j === pieceIndex) continue;
    var p = state.pieces[j];
    // 判断这个块的中心是否在目标网格内
    var px = p.currentX + pieceWidth / 2;
    var py = p.currentY + pieceHeight / 2;
    var pCol = Math.floor(px / pieceWidth);
    var pRow = Math.floor(py / pieceHeight);
    if (pCol === dropCol && pRow === dropRow) {
      targetPiece = p;
      targetIndex = j;
      break;
    }
  }

  // 拖拽块原来的网格位置
  var origX = piece._swapX !== undefined ? piece._swapX : piece.currentX;
  var origY = piece._swapY !== undefined ? piece._swapY : piece.currentY;

  if (targetPiece) {
    // 记录动画起始位置（拖拽块从当前拖拽位置开始，目标块从原位置开始）
    piece._animFromX = dropPosition.x;
    piece._animFromY = dropPosition.y;
    targetPiece._animFromX = targetPiece.currentX;
    targetPiece._animFromY = targetPiece.currentY;

    // 交换最终位置
    piece.currentX = targetX;
    piece.currentY = targetY;
    targetPiece.currentX = origX;
    targetPiece.currentY = origY;

    piece.isPlaced = (piece.currentX === piece.correctCol * pieceWidth &&
                      piece.currentY === piece.correctRow * pieceHeight);
    targetPiece.isPlaced = (targetPiece.currentX === targetPiece.correctCol * pieceWidth &&
                            targetPiece.currentY === targetPiece.correctRow * pieceHeight);

    return { swapped: true, steps: newSteps };
  } else {
    // 没有目标块，吸附到目标网格
    piece._animFromX = dropPosition.x;
    piece._animFromY = dropPosition.y;

    piece.currentX = targetX;
    piece.currentY = targetY;
    piece.isPlaced = (piece.currentX === piece.correctCol * pieceWidth &&
                      piece.currentY === piece.correctRow * pieceHeight);

    return { swapped: true, steps: newSteps };
  }
}

/**
 * 检查是否所有拼图块都在正确位置
 * @param {GameState} state - 当前游戏状态
 * @returns {boolean}
 */
function checkCompletion(state) {
  if (!state.pieces || state.pieces.length === 0) {
    return false;
  }

  for (var i = 0; i < state.pieces.length; i++) {
    if (!state.pieces[i].isPlaced) {
      return false;
    }
  }

  return true;
}

module.exports = {
  initGame: initGame,
  shufflePieces: shufflePieces,
  handleDrop: handleDrop,
  checkCompletion: checkCompletion,
  SNAP_THRESHOLD: SNAP_THRESHOLD
};
