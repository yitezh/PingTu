/**
 * 图片切割器模块
 * 将图片切割为规则矩形块或不规则拼图块
 */

/**
 * 尝试加载不规则路径生成器模块
 * 如果模块尚未实现，返回 null
 */
function loadIrregularPathModule() {
  try {
    return require('./irregular-path');
  } catch (e) {
    return null;
  }
}

/**
 * 将图片切割为规则矩形拼图块
 * @param {string} imagePath - 图片路径
 * @param {number} gridSize - 网格尺寸
 * @param {CanvasContext} ctx - Canvas上下文
 * @returns {Array<Object>} 规则拼图块数组
 */
function cutRegular(imagePath, gridSize, ctx) {
  var canvasWidth = ctx.canvas ? ctx.canvas.width : 750;
  var canvasHeight = ctx.canvas ? ctx.canvas.height : 750;
  var pieceWidth = canvasWidth / gridSize;
  var pieceHeight = canvasHeight / gridSize;
  var pieces = [];
  var id = 0;

  for (var row = 0; row < gridSize; row++) {
    for (var col = 0; col < gridSize; col++) {
      pieces.push({
        id: id,
        correctRow: row,
        correctCol: col,
        currentX: col * pieceWidth,
        currentY: row * pieceHeight,
        isPlaced: false,
        type: 'regular',
        clipPath: null,
        imageData: null
      });
      id++;
    }
  }

  return pieces;
}

/**
 * 将图片切割为不规则拼图块
 * @param {string} imagePath - 图片路径
 * @param {number} gridSize - 网格尺寸
 * @param {CanvasContext} ctx - Canvas上下文
 * @returns {Array<Object>} 不规则拼图块数组
 */
function cutIrregular(imagePath, gridSize, ctx) {
  var canvasWidth = ctx.canvas ? ctx.canvas.width : 750;
  var canvasHeight = ctx.canvas ? ctx.canvas.height : 750;
  var pieceWidth = canvasWidth / gridSize;
  var pieceHeight = canvasHeight / gridSize;
  var pieces = [];
  var id = 0;

  // Try to load irregular path generator
  var irregularPath = loadIrregularPathModule();
  var edgeMap = null;

  if (irregularPath && typeof irregularPath.generateEdgeMap === 'function') {
    edgeMap = irregularPath.generateEdgeMap(gridSize);
  }

  for (var row = 0; row < gridSize; row++) {
    for (var col = 0; col < gridSize; col++) {
      var clipPath = null;

      if (irregularPath && edgeMap && typeof irregularPath.generatePiecePath === 'function') {
        clipPath = irregularPath.generatePiecePath(row, col, gridSize, pieceWidth, pieceHeight, edgeMap);
      }

      pieces.push({
        id: id,
        correctRow: row,
        correctCol: col,
        currentX: col * pieceWidth,
        currentY: row * pieceHeight,
        isPlaced: false,
        type: 'irregular',
        clipPath: clipPath,
        imageData: null
      });
      id++;
    }
  }

  return pieces;
}

module.exports = {
  cutRegular: cutRegular,
  cutIrregular: cutIrregular
};
