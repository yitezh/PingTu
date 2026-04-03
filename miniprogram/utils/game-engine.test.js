/**
 * 游戏引擎模块单元测试
 */

// Mock puzzle-cutter module
jest.mock('./puzzle-cutter', function() {
  return {
    cutRegular: function(imagePath, gridSize, ctx) {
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
    },
    cutIrregular: function(imagePath, gridSize, ctx) {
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
            type: 'irregular',
            clipPath: null,
            imageData: null
          });
          id++;
        }
      }
      return pieces;
    }
  };
});

var gameEngine = require('./game-engine');

describe('initGame', function() {
  test('should return a valid GameState for regular pieceType', function() {
    var config = {
      gridSize: 3,
      pieceType: 'regular',
      imageRatio: '1:1',
      levelIndex: 1,
      difficulty: 'easy',
      timeLimit: 120,
      starThresholds: { excellentSteps: 12, goodSteps: 20 }
    };

    var state = gameEngine.initGame('test.jpg', config);

    expect(state.imagePath).toBe('test.jpg');
    expect(state.config).toBe(config);
    expect(state.steps).toBe(0);
    expect(state.isCompleted).toBe(false);
    expect(state.isPaused).toBe(false);
    expect(state.pieces).toHaveLength(9); // 3x3
    expect(state.levelIndex).toBe(1);
  });

  test('should return a valid GameState for irregular pieceType', function() {
    var config = {
      gridSize: 4,
      pieceType: 'irregular',
      imageRatio: '1:1',
      levelIndex: 7,
      difficulty: 'hard',
      timeLimit: 300,
      starThresholds: { excellentSteps: 40, goodSteps: 65 }
    };

    var state = gameEngine.initGame('hard.jpg', config);

    expect(state.pieces).toHaveLength(16); // 4x4
    expect(state.levelIndex).toBe(7);
  });

  test('should use 750x562 canvas for 4:3 ratio', function() {
    var config = {
      gridSize: 3,
      pieceType: 'regular',
      imageRatio: '4:3',
      levelIndex: 2,
      difficulty: 'easy',
      timeLimit: 120,
      starThresholds: { excellentSteps: 12, goodSteps: 20 }
    };

    var state = gameEngine.initGame('test43.jpg', config);
    expect(state.pieces).toHaveLength(9);
  });

  test('should shuffle pieces so they are not in original positions', function() {
    var config = {
      gridSize: 3,
      pieceType: 'regular',
      imageRatio: '1:1',
      levelIndex: 1,
      difficulty: 'easy',
      timeLimit: 120,
      starThresholds: { excellentSteps: 12, goodSteps: 20 }
    };

    var state = gameEngine.initGame('test.jpg', config);

    // At least one piece should not be in its correct position
    var allInPlace = state.pieces.every(function(p) {
      var correctX = p.correctCol * (750 / 3);
      var correctY = p.correctRow * (750 / 3);
      return p.currentX === correctX && p.currentY === correctY;
    });

    expect(allInPlace).toBe(false);
  });
});

describe('shufflePieces', function() {
  function createPieces(gridSize) {
    var pieces = [];
    var pieceWidth = 750 / gridSize;
    var pieceHeight = 750 / gridSize;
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

  test('should return a new array without mutating original', function() {
    var pieces = createPieces(3);
    var originalX = pieces.map(function(p) { return p.currentX; });
    var result = gameEngine.shufflePieces(pieces, 'regular');

    // Original should be unchanged
    pieces.forEach(function(p, i) {
      expect(p.currentX).toBe(originalX[i]);
    });

    // Result should be a different array
    expect(result).not.toBe(pieces);
  });

  test('should produce arrangement different from original for regular type', function() {
    var pieces = createPieces(3);
    var result = gameEngine.shufflePieces(pieces, 'regular');

    var allSame = result.every(function(p, i) {
      return p.currentX === pieces[i].currentX && p.currentY === pieces[i].currentY;
    });

    expect(allSame).toBe(false);
  });

  test('should set isPlaced to false for all pieces', function() {
    var pieces = createPieces(3);
    pieces[0].isPlaced = true;
    var result = gameEngine.shufflePieces(pieces, 'regular');

    result.forEach(function(p) {
      expect(p.isPlaced).toBe(false);
    });
  });

  test('should scatter irregular pieces to waiting area below board', function() {
    var pieces = createPieces(3);
    var result = gameEngine.shufflePieces(pieces, 'irregular');

    result.forEach(function(p) {
      expect(p.currentY).toBeGreaterThanOrEqual(800);
    });
  });

  test('should handle single piece array', function() {
    var pieces = [{
      id: 0, correctRow: 0, correctCol: 0,
      currentX: 0, currentY: 0,
      isPlaced: false, type: 'regular',
      clipPath: null, imageData: null
    }];

    var result = gameEngine.shufflePieces(pieces, 'regular');
    expect(result).toHaveLength(1);
    expect(result[0]).not.toBe(pieces[0]); // new object
  });
});

describe('handleDrop', function() {
  function createState() {
    return {
      config: {
        gridSize: 3,
        pieceType: 'regular',
        imageRatio: '1:1'
      },
      pieces: [
        { id: 0, correctRow: 0, correctCol: 0, currentX: 500, currentY: 500, isPlaced: false },
        { id: 1, correctRow: 0, correctCol: 1, currentX: 0, currentY: 250, isPlaced: false },
        { id: 2, correctRow: 1, correctCol: 0, currentX: 250, currentY: 0, isPlaced: false }
      ],
      steps: 5,
      isCompleted: false,
      isPaused: false
    };
  }

  test('should snap piece when dropped within threshold of correct position', function() {
    var state = createState();
    // Piece 0 correct position: col=0, row=0 => x=0, y=0
    // Drop at (10, 15) which is within 30px threshold
    var result = gameEngine.handleDrop(state, 0, { x: 10, y: 15 });

    expect(result.snapped).toBe(true);
    expect(result.piece.currentX).toBe(0);
    expect(result.piece.currentY).toBe(0);
    expect(result.piece.isPlaced).toBe(true);
    expect(result.steps).toBe(6);
  });

  test('should return piece to previous position when dropped outside threshold', function() {
    var state = createState();
    // Piece 0 correct position: x=0, y=0
    // Drop at (200, 200) which is far from correct
    var result = gameEngine.handleDrop(state, 0, { x: 200, y: 200 });

    expect(result.snapped).toBe(false);
    expect(result.piece.currentX).toBe(500); // original position
    expect(result.piece.currentY).toBe(500);
    expect(result.piece.isPlaced).toBe(false);
    expect(result.steps).toBe(6);
  });

  test('should always increment steps by 1', function() {
    var state = createState();
    var result1 = gameEngine.handleDrop(state, 0, { x: 0, y: 0 });
    expect(result1.steps).toBe(6);

    var result2 = gameEngine.handleDrop(state, 1, { x: 999, y: 999 });
    expect(result2.steps).toBe(6); // state.steps is still 5
  });

  test('should handle non-existent piece ID', function() {
    var state = createState();
    var result = gameEngine.handleDrop(state, 999, { x: 0, y: 0 });

    expect(result.snapped).toBe(false);
    expect(result.piece).toBeNull();
    expect(result.steps).toBe(5); // no increment
  });

  test('should snap at exactly threshold boundary (29px)', function() {
    var state = createState();
    // Piece 0 correct position: x=0, y=0
    // Drop at (29, 29) - within threshold (< 30)
    var result = gameEngine.handleDrop(state, 0, { x: 29, y: 29 });

    expect(result.snapped).toBe(true);
    expect(result.piece.isPlaced).toBe(true);
  });

  test('should NOT snap at exactly 30px (threshold is strict <)', function() {
    var state = createState();
    // Drop at (30, 0) - at threshold boundary (not < 30)
    var result = gameEngine.handleDrop(state, 0, { x: 30, y: 0 });

    expect(result.snapped).toBe(false);
  });

  test('should work with 4:3 ratio canvas', function() {
    var state = {
      config: {
        gridSize: 3,
        pieceType: 'regular',
        imageRatio: '4:3'
      },
      pieces: [
        { id: 0, correctRow: 0, correctCol: 0, currentX: 400, currentY: 300, isPlaced: false }
      ],
      steps: 0
    };

    // Correct position for piece 0: x=0, y=0
    var result = gameEngine.handleDrop(state, 0, { x: 5, y: 5 });
    expect(result.snapped).toBe(true);
    expect(result.piece.currentX).toBe(0);
    expect(result.piece.currentY).toBe(0);
  });
});

describe('checkCompletion', function() {
  test('should return true when all pieces are placed', function() {
    var state = {
      pieces: [
        { id: 0, isPlaced: true },
        { id: 1, isPlaced: true },
        { id: 2, isPlaced: true }
      ]
    };

    expect(gameEngine.checkCompletion(state)).toBe(true);
  });

  test('should return false when any piece is not placed', function() {
    var state = {
      pieces: [
        { id: 0, isPlaced: true },
        { id: 1, isPlaced: false },
        { id: 2, isPlaced: true }
      ]
    };

    expect(gameEngine.checkCompletion(state)).toBe(false);
  });

  test('should return false when no pieces are placed', function() {
    var state = {
      pieces: [
        { id: 0, isPlaced: false },
        { id: 1, isPlaced: false }
      ]
    };

    expect(gameEngine.checkCompletion(state)).toBe(false);
  });

  test('should return false for empty pieces array', function() {
    expect(gameEngine.checkCompletion({ pieces: [] })).toBe(false);
  });

  test('should return false for null/undefined pieces', function() {
    expect(gameEngine.checkCompletion({ pieces: null })).toBe(false);
    expect(gameEngine.checkCompletion({})).toBe(false);
  });
});

describe('SNAP_THRESHOLD', function() {
  test('should be 30 pixels', function() {
    expect(gameEngine.SNAP_THRESHOLD).toBe(30);
  });
});
