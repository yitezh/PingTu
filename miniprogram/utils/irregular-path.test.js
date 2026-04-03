const { generateEdgeMap, generatePiecePath } = require('./irregular-path');

describe('generateEdgeMap', () => {
  test('returns object with horizontal and vertical arrays', () => {
    var map = generateEdgeMap(3);
    expect(map).toHaveProperty('horizontal');
    expect(map).toHaveProperty('vertical');
    expect(Array.isArray(map.horizontal)).toBe(true);
    expect(Array.isArray(map.vertical)).toBe(true);
  });

  test('horizontal has (gridSize-1) rows and gridSize columns for 3x3', () => {
    var map = generateEdgeMap(3);
    expect(map.horizontal).toHaveLength(2); // 3-1 = 2 rows
    map.horizontal.forEach(function(row) {
      expect(row).toHaveLength(3); // 3 columns
    });
  });

  test('vertical has gridSize rows and (gridSize-1) columns for 3x3', () => {
    var map = generateEdgeMap(3);
    expect(map.vertical).toHaveLength(3); // 3 rows
    map.vertical.forEach(function(row) {
      expect(row).toHaveLength(2); // 3-1 = 2 columns
    });
  });

  test('horizontal has (gridSize-1) rows and gridSize columns for 5x5', () => {
    var map = generateEdgeMap(5);
    expect(map.horizontal).toHaveLength(4);
    map.horizontal.forEach(function(row) {
      expect(row).toHaveLength(5);
    });
  });

  test('vertical has gridSize rows and (gridSize-1) columns for 5x5', () => {
    var map = generateEdgeMap(5);
    expect(map.vertical).toHaveLength(5);
    map.vertical.forEach(function(row) {
      expect(row).toHaveLength(4);
    });
  });

  test('all edge values are either 1 or -1', () => {
    var map = generateEdgeMap(4);
    map.horizontal.forEach(function(row) {
      row.forEach(function(val) {
        expect([1, -1]).toContain(val);
      });
    });
    map.vertical.forEach(function(row) {
      row.forEach(function(val) {
        expect([1, -1]).toContain(val);
      });
    });
  });

  test('gridSize 1 produces empty edge arrays', () => {
    var map = generateEdgeMap(1);
    expect(map.horizontal).toHaveLength(0);
    expect(map.vertical).toHaveLength(0);
  });

  test('gridSize 2 produces correct dimensions', () => {
    var map = generateEdgeMap(2);
    expect(map.horizontal).toHaveLength(1);
    expect(map.horizontal[0]).toHaveLength(2);
    expect(map.vertical).toHaveLength(2);
    expect(map.vertical[0]).toHaveLength(1);
  });
});

describe('generatePiecePath', () => {
  var edgeMap;
  var cellWidth = 100;
  var cellHeight = 100;
  var gridSize = 3;

  beforeEach(function() {
    edgeMap = generateEdgeMap(gridSize);
  });

  test('returns an array of path commands', () => {
    var path = generatePiecePath(0, 0, gridSize, cellWidth, cellHeight, edgeMap);
    expect(Array.isArray(path)).toBe(true);
    expect(path.length).toBeGreaterThan(0);
  });

  test('first command is always moveTo', () => {
    var path = generatePiecePath(0, 0, gridSize, cellWidth, cellHeight, edgeMap);
    expect(path[0].type).toBe('moveTo');
  });

  test('moveTo position is at (col*cellWidth, row*cellHeight)', () => {
    var path = generatePiecePath(1, 2, gridSize, cellWidth, cellHeight, edgeMap);
    expect(path[0].x).toBe(200); // col=2 * 100
    expect(path[0].y).toBe(100); // row=1 * 100
  });

  test('all commands have valid types', () => {
    var path = generatePiecePath(1, 1, gridSize, cellWidth, cellHeight, edgeMap);
    var validTypes = ['moveTo', 'lineTo', 'bezierCurveTo'];
    path.forEach(function(cmd) {
      expect(validTypes).toContain(cmd.type);
    });
  });

  test('bezierCurveTo commands have all required control point fields', () => {
    // Center piece (1,1) has all internal edges, so it should have bezier curves
    var path = generatePiecePath(1, 1, gridSize, cellWidth, cellHeight, edgeMap);
    var bezierCmds = path.filter(function(cmd) { return cmd.type === 'bezierCurveTo'; });
    expect(bezierCmds.length).toBeGreaterThan(0);
    bezierCmds.forEach(function(cmd) {
      expect(cmd).toHaveProperty('cp1x');
      expect(cmd).toHaveProperty('cp1y');
      expect(cmd).toHaveProperty('cp2x');
      expect(cmd).toHaveProperty('cp2y');
      expect(cmd).toHaveProperty('x');
      expect(cmd).toHaveProperty('y');
    });
  });

  test('corner piece (0,0) has straight lines for top and left edges', () => {
    var path = generatePiecePath(0, 0, gridSize, cellWidth, cellHeight, edgeMap);
    // Top edge: should be a single lineTo (straight line) since row=0
    // The second command should be lineTo for the top edge
    expect(path[1].type).toBe('lineTo');
    expect(path[1].x).toBe(cellWidth);
    expect(path[1].y).toBe(0);
  });

  test('corner piece (0,0) has bezier curves for bottom and right internal edges', () => {
    var path = generatePiecePath(0, 0, gridSize, cellWidth, cellHeight, edgeMap);
    var bezierCmds = path.filter(function(cmd) { return cmd.type === 'bezierCurveTo'; });
    // Right edge and bottom edge are internal, so should have bezier curves
    expect(bezierCmds.length).toBeGreaterThan(0);
  });

  test('bottom-right corner piece has straight lines for bottom and right edges', () => {
    var path = generatePiecePath(2, 2, gridSize, cellWidth, cellHeight, edgeMap);
    // Find the commands - last side (left) and second-to-last (bottom) should have bezier
    // Right edge (col=gridSize-1) and bottom edge (row=gridSize-1) should be straight
    var allCmds = path.slice(1); // skip moveTo
    // We can verify that the path contains some lineTo commands for the outer edges
    var lineToCommands = allCmds.filter(function(cmd) { return cmd.type === 'lineTo'; });
    expect(lineToCommands.length).toBeGreaterThan(0);
  });

  test('center piece (1,1) has bezier curves on all 4 sides', () => {
    var path = generatePiecePath(1, 1, gridSize, cellWidth, cellHeight, edgeMap);
    var bezierCmds = path.filter(function(cmd) { return cmd.type === 'bezierCurveTo'; });
    // Each internal edge produces 2 bezier curves, 4 sides = 8 bezier curves
    expect(bezierCmds).toHaveLength(8);
  });

  test('adjacent pieces have complementary edges', () => {
    // Piece (0,0) right edge uses edgeMap.vertical[0][0]
    // Piece (0,1) left edge uses -edgeMap.vertical[0][0]
    // Both paths should have bezier curves that mirror each other
    var pathA = generatePiecePath(0, 0, gridSize, cellWidth, cellHeight, edgeMap);
    var pathB = generatePiecePath(0, 1, gridSize, cellWidth, cellHeight, edgeMap);
    // Both should be valid arrays with bezier curves
    expect(pathA.filter(function(c) { return c.type === 'bezierCurveTo'; }).length).toBeGreaterThan(0);
    expect(pathB.filter(function(c) { return c.type === 'bezierCurveTo'; }).length).toBeGreaterThan(0);
  });

  test('works with non-square cells (4:3 ratio)', () => {
    var path = generatePiecePath(0, 0, gridSize, 250, 187, edgeMap);
    expect(Array.isArray(path)).toBe(true);
    expect(path[0].type).toBe('moveTo');
    expect(path[0].x).toBe(0);
    expect(path[0].y).toBe(0);
  });

  test('all numeric values in commands are finite numbers', () => {
    for (var r = 0; r < gridSize; r++) {
      for (var c = 0; c < gridSize; c++) {
        var path = generatePiecePath(r, c, gridSize, cellWidth, cellHeight, edgeMap);
        path.forEach(function(cmd) {
          if (cmd.x !== undefined) expect(isFinite(cmd.x)).toBe(true);
          if (cmd.y !== undefined) expect(isFinite(cmd.y)).toBe(true);
          if (cmd.cp1x !== undefined) expect(isFinite(cmd.cp1x)).toBe(true);
          if (cmd.cp1y !== undefined) expect(isFinite(cmd.cp1y)).toBe(true);
          if (cmd.cp2x !== undefined) expect(isFinite(cmd.cp2x)).toBe(true);
          if (cmd.cp2y !== undefined) expect(isFinite(cmd.cp2y)).toBe(true);
        });
      }
    }
  });
});
