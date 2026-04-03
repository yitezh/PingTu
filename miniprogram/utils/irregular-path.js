/**
 * 不规则路径生成器模块
 * 为拼图块生成带有凸起和凹槽的不规则裁剪路径
 */

/**
 * 生成整个网格的边缘凸凹映射表
 * 水平边：(gridSize-1) 行 × gridSize 列，表示行与行之间的内部水平边
 * 垂直边：gridSize 行 × (gridSize-1) 列，表示列与列之间的内部垂直边
 * 值为 1 表示凸起(tab)，-1 表示凹槽(blank)
 * 相邻块自动互补：一块的凸起对应邻块的凹槽
 *
 * @param {number} gridSize - 网格尺寸
 * @returns {{horizontal: Array<Array<number>>, vertical: Array<Array<number>>}}
 */
function generateEdgeMap(gridSize) {
  var horizontal = [];
  var vertical = [];

  // 水平内部边：(gridSize-1) 行，每行 gridSize 条边
  for (var row = 0; row < gridSize - 1; row++) {
    var hRow = [];
    for (var col = 0; col < gridSize; col++) {
      hRow.push(Math.random() < 0.5 ? 1 : -1);
    }
    horizontal.push(hRow);
  }

  // 垂直内部边：gridSize 行，每行 (gridSize-1) 条边
  // 当 gridSize <= 1 时没有内部垂直边
  if (gridSize > 1) {
    for (var row = 0; row < gridSize; row++) {
      var vRow = [];
      for (var col = 0; col < gridSize - 1; col++) {
        vRow.push(Math.random() < 0.5 ? 1 : -1);
      }
      vertical.push(vRow);
    }
  }

  return {
    horizontal: horizontal,
    vertical: vertical
  };
}

/**
 * 绘制一条带有凸起或凹槽的贝塞尔曲线边
 * 在边的中间位置生成一个 tab（凸起）或 blank（凹槽）
 *
 * @param {Array} commands - 路径命令数组（会被修改）
 * @param {number} fromX - 起点 X
 * @param {number} fromY - 起点 Y
 * @param {number} toX - 终点 X
 * @param {number} toY - 终点 Y
 * @param {number} direction - 1 为凸起，-1 为凹槽
 */
function drawEdgeWithTab(commands, fromX, fromY, toX, toY, direction) {
  // 边的方向向量
  var dx = toX - fromX;
  var dy = toY - fromY;
  var edgeLen = Math.sqrt(dx * dx + dy * dy);

  // 单位方向向量（沿边方向）
  var ux = dx / edgeLen;
  var uy = dy / edgeLen;

  // 法向量（垂直于边方向，用于凸起/凹槽偏移）
  var nx = -uy;
  var ny = ux;

  // Tab 尺寸参数（相对于边长）
  var tabSize = edgeLen * 0.2;

  // 边上的关键点位置
  var p1x = fromX + dx * 0.35;
  var p1y = fromY + dy * 0.35;
  var p2x = fromX + dx * 0.5;
  var p2y = fromY + dy * 0.5;
  var p3x = fromX + dx * 0.65;
  var p3y = fromY + dy * 0.65;

  // 从起点到 tab 开始处画直线
  commands.push({ type: 'lineTo', x: p1x, y: p1y });

  // 第一段贝塞尔曲线：从 tab 开始到 tab 顶部
  var cp1x = p1x + nx * direction * tabSize * 0.1;
  var cp1y = p1y + ny * direction * tabSize * 0.1;
  var cp2x = p2x - ux * tabSize * 0.3 + nx * direction * tabSize;
  var cp2y = p2y - uy * tabSize * 0.3 + ny * direction * tabSize;
  var midX = p2x + nx * direction * tabSize;
  var midY = p2y + ny * direction * tabSize;

  commands.push({
    type: 'bezierCurveTo',
    cp1x: cp1x, cp1y: cp1y,
    cp2x: cp2x, cp2y: cp2y,
    x: midX, y: midY
  });

  // 第二段贝塞尔曲线：从 tab 顶部到 tab 结束
  var cp3x = p2x + ux * tabSize * 0.3 + nx * direction * tabSize;
  var cp3y = p2y + uy * tabSize * 0.3 + ny * direction * tabSize;
  var cp4x = p3x + nx * direction * tabSize * 0.1;
  var cp4y = p3y + ny * direction * tabSize * 0.1;

  commands.push({
    type: 'bezierCurveTo',
    cp1x: cp3x, cp1y: cp3y,
    cp2x: cp4x, cp2y: cp4y,
    x: p3x, y: p3y
  });

  // 从 tab 结束到终点画直线
  commands.push({ type: 'lineTo', x: toX, y: toY });
}

/**
 * 为网格中的一个单元格生成不规则拼图块的裁剪路径
 * 外边缘为直线，内部边使用贝塞尔曲线生成凸起或凹槽
 *
 * @param {number} row - 行索引
 * @param {number} col - 列索引
 * @param {number} gridSize - 网格尺寸
 * @param {number} cellWidth - 单元格宽度
 * @param {number} cellHeight - 单元格高度
 * @param {{horizontal: Array<Array<number>>, vertical: Array<Array<number>>}} edgeMap - 边缘凸凹映射表
 * @returns {Array<Object>} 路径命令数组
 */
function generatePiecePath(row, col, gridSize, cellWidth, cellHeight, edgeMap) {
  var x = col * cellWidth;
  var y = row * cellHeight;
  var commands = [];

  // 起点：左上角
  commands.push({ type: 'moveTo', x: x, y: y });

  // 上边 (从左上到右上)
  if (row === 0) {
    // 外边缘：直线
    commands.push({ type: 'lineTo', x: x + cellWidth, y: y });
  } else {
    // 内部边：edgeMap.horizontal[row-1][col]
    // 上方块看这条边是它的下边，值为 v，当前块看这条边是上边，方向取反 -v
    var topEdge = -edgeMap.horizontal[row - 1][col];
    drawEdgeWithTab(commands, x, y, x + cellWidth, y, topEdge);
  }

  // 右边 (从右上到右下)
  if (col === gridSize - 1) {
    commands.push({ type: 'lineTo', x: x + cellWidth, y: y + cellHeight });
  } else {
    // 内部边：edgeMap.vertical[row][col]
    var rightEdge = edgeMap.vertical[row][col];
    drawEdgeWithTab(commands, x + cellWidth, y, x + cellWidth, y + cellHeight, rightEdge);
  }

  // 下边 (从右下到左下)
  if (row === gridSize - 1) {
    commands.push({ type: 'lineTo', x: x, y: y + cellHeight });
  } else {
    // 内部边：edgeMap.horizontal[row][col]
    // 当前块的下边，值为 v
    var bottomEdge = edgeMap.horizontal[row][col];
    drawEdgeWithTab(commands, x + cellWidth, y + cellHeight, x, y + cellHeight, bottomEdge);
  }

  // 左边 (从左下到左上)
  if (col === 0) {
    commands.push({ type: 'lineTo', x: x, y: y });
  } else {
    // 内部边：edgeMap.vertical[row][col-1]
    // 左方块看这条边是它的右边，值为 v，当前块看这条边是左边，方向取反 -v
    var leftEdge = -edgeMap.vertical[row][col - 1];
    drawEdgeWithTab(commands, x, y + cellHeight, x, y, leftEdge);
  }

  return commands;
}

module.exports = {
  generateEdgeMap: generateEdgeMap,
  generatePiecePath: generatePiecePath
};
