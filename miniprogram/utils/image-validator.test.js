// Mock wx.getImageInfo before requiring the module
const mockGetImageInfo = jest.fn();
global.wx = { getImageInfo: mockGetImageInfo };

const { validateImage } = require('./image-validator');

describe('validateImage', () => {
  beforeEach(() => {
    mockGetImageInfo.mockReset();
  });

  test('returns valid=true and ratio="1:1" for 750×750', async () => {
    mockGetImageInfo.mockImplementation(({ success }) => {
      success({ width: 750, height: 750 });
    });
    const result = await validateImage('/images/test.jpg');
    expect(result).toEqual({ valid: true, width: 750, height: 750, ratio: '1:1' });
  });

  test('returns valid=true and ratio="4:3" for 750×562', async () => {
    mockGetImageInfo.mockImplementation(({ success }) => {
      success({ width: 750, height: 562 });
    });
    const result = await validateImage('/images/test.jpg');
    expect(result).toEqual({ valid: true, width: 750, height: 562, ratio: '4:3' });
  });

  test('returns valid=false and ratio=null for other dimensions', async () => {
    mockGetImageInfo.mockImplementation(({ success }) => {
      success({ width: 800, height: 600 });
    });
    const result = await validateImage('/images/test.jpg');
    expect(result).toEqual({ valid: false, width: 800, height: 600, ratio: null });
  });

  test('returns valid=false for 750×500', async () => {
    mockGetImageInfo.mockImplementation(({ success }) => {
      success({ width: 750, height: 500 });
    });
    const result = await validateImage('/images/test.jpg');
    expect(result.valid).toBe(false);
    expect(result.ratio).toBeNull();
  });

  test('rejects when wx.getImageInfo fails', async () => {
    mockGetImageInfo.mockImplementation(({ fail }) => {
      fail(new Error('image not found'));
    });
    await expect(validateImage('/images/missing.jpg')).rejects.toThrow('image not found');
  });

  test('passes imagePath as src to wx.getImageInfo', async () => {
    mockGetImageInfo.mockImplementation(({ success }) => {
      success({ width: 750, height: 750 });
    });
    await validateImage('/my/path.png');
    expect(mockGetImageInfo).toHaveBeenCalledWith(
      expect.objectContaining({ src: '/my/path.png' })
    );
  });
});
