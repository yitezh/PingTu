const { cutRegular, cutIrregular } = require('./puzzle-cutter');

// Mock canvas context
function createMockCtx(width, height) {
  return {
    canvas: { width: width || 750, height: height || 750 }
  };
}

describe('cutRegular', () => {
  test('generates exactly gridSize × gridSize pieces for 3x3', () => {
    var pieces = cutRegular('test.jpg', 3, createMockCtx());
    expect(pieces).toHaveLength(9);
  });

  test('generates exactly gridSize × gridSize pieces for 4x4', () => {
    var pieces = cutRegular('test.jpg', 4, createMockCtx());
    expect(pieces).toHaveLength(16);
  });

  test('generates exactly gridSize × gridSize pieces for 5x5', () => {
    var pieces = cutRegular('test.jpg', 5, createMockCtx());
    expect(pieces).toHaveLength(25);
  });

  test('each piece has sequential id starting from 0', () => {
    var pieces = cutRegular('test.jpg', 3, createMockCtx());
    for (var i = 0; i < pieces.length; i++) {
      expect(pieces[i].id).toBe(i);
    }
  });

  test('each piece has correct row and col', () => {
    var pieces = cutRegular('test.jpg', 3, createMockCtx());
    var id = 0;
    for (var row = 0; row < 3; row++) {
      for (var col = 0; col < 3; col++) {
        expect(pieces[id].correctRow).toBe(row);
        expect(pieces[id].correctCol).toBe(col);
        id++;
      }
    }
  });

  test('each piece has type "regular" and clipPath null', () => {
    var pieces = cutRegular('test.jpg', 3, createMockCtx());
    pieces.forEach(function(piece) {
      expect(piece.type).toBe('regular');
      expect(piece.clipPath).toBeNull();
    });
  });

  test('each piece has isPlaced false and imageData null', () => {
    var pieces = cutRegular('test.jpg', 3, createMockCtx());
    pieces.forEach(function(piece) {
      expect(piece.isPlaced).toBe(false);
      expect(piece.imageData).toBeNull();
    });
  });

  test('currentX and currentY are set to correct positions based on canvas size', () => {
    var ctx = createMockCtx(750, 750);
    var pieces = cutRegular('test.jpg', 3, ctx);
    // pieceWidth = 750/3 = 250, pieceHeight = 750/3 = 250
    expect(pieces[0].currentX).toBe(0);
    expect(pieces[0].currentY).toBe(0);
    expect(pieces[1].currentX).toBe(250);
    expect(pieces[1].currentY).toBe(0);
    expect(pieces[3].currentX).toBe(0);
    expect(pieces[3].currentY).toBe(250);
  });

  test('works with 4:3 canvas ratio (750x562)', () => {
    var ctx = createMockCtx(750, 562);
    var pieces = cutRegular('test.jpg', 3, ctx);
    expect(pieces).toHaveLength(9);
    // pieceWidth = 750/3 = 250, pieceHeight ≈ 562/3 ≈ 187.33
    expect(pieces[0].currentX).toBe(0);
    expect(pieces[0].currentY).toBe(0);
    expect(pieces[3].currentX).toBe(0);
    expect(pieces[3].currentY).toBeCloseTo(562 / 3, 5);
  });

  test('defaults to 750x750 when ctx.canvas is missing', () => {
    var pieces = cutRegular('test.jpg', 3, {});
    expect(pieces).toHaveLength(9);
    expect(pieces[1].currentX).toBe(250);
  });
});

describe('cutIrregular', () => {
  test('generates exactly gridSize × gridSize pieces for 3x3', () => {
    var pieces = cutIrregular('test.jpg', 3, createMockCtx());
    expect(pieces).toHaveLength(9);
  });

  test('generates exactly gridSize × gridSize pieces for 5x5', () => {
    var pieces = cutIrregular('test.jpg', 5, createMockCtx());
    expect(pieces).toHaveLength(25);
  });

  test('each piece has type "irregular"', () => {
    var pieces = cutIrregular('test.jpg', 3, createMockCtx());
    pieces.forEach(function(piece) {
      expect(piece.type).toBe('irregular');
    });
  });

  test('each piece has sequential id starting from 0', () => {
    var pieces = cutIrregular('test.jpg', 3, createMockCtx());
    for (var i = 0; i < pieces.length; i++) {
      expect(pieces[i].id).toBe(i);
    }
  });

  test('each piece has correct row and col', () => {
    var pieces = cutIrregular('test.jpg', 3, createMockCtx());
    var id = 0;
    for (var row = 0; row < 3; row++) {
      for (var col = 0; col < 3; col++) {
        expect(pieces[id].correctRow).toBe(row);
        expect(pieces[id].correctCol).toBe(col);
        id++;
      }
    }
  });

  test('clipPath is an array of path commands when irregular-path module is available', () => {
    var pieces = cutIrregular('test.jpg', 3, createMockCtx());
    pieces.forEach(function(piece) {
      expect(Array.isArray(piece.clipPath)).toBe(true);
      expect(piece.clipPath.length).toBeGreaterThan(0);
      expect(piece.clipPath[0].type).toBe('moveTo');
    });
  });

  test('each piece has isPlaced false and imageData null', () => {
    var pieces = cutIrregular('test.jpg', 3, createMockCtx());
    pieces.forEach(function(piece) {
      expect(piece.isPlaced).toBe(false);
      expect(piece.imageData).toBeNull();
    });
  });

  test('currentX and currentY are set to correct positions', () => {
    var ctx = createMockCtx(750, 750);
    var pieces = cutIrregular('test.jpg', 3, ctx);
    expect(pieces[0].currentX).toBe(0);
    expect(pieces[0].currentY).toBe(0);
    expect(pieces[1].currentX).toBe(250);
    expect(pieces[4].currentX).toBe(250);
    expect(pieces[4].currentY).toBe(250);
  });
});
