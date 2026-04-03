const { getShareFriendConfig, getShareTimelineConfig, formatStars, buildShareTitle } = require('./share');

const sampleData = {
  levelIndex: 3,
  stars: 3,
  remainingTime: 60,
  steps: 15,
  thumbnailPath: '/images/puzzles/level3.jpg'
};

describe('formatStars', () => {
  test('returns 1 star emoji for 1 star', () => {
    expect(formatStars(1)).toBe('⭐');
  });

  test('returns 2 star emojis for 2 stars', () => {
    expect(formatStars(2)).toBe('⭐⭐');
  });

  test('returns 3 star emojis for 3 stars', () => {
    expect(formatStars(3)).toBe('⭐⭐⭐');
  });
});

describe('buildShareTitle', () => {
  test('includes level number, stars, and remaining time', () => {
    const title = buildShareTitle(sampleData);
    expect(title).toContain('第3关');
    expect(title).toContain('⭐⭐⭐');
    expect(title).toContain('60秒');
  });
});

describe('getShareFriendConfig', () => {
  test('returns correct wx.shareAppMessage config', () => {
    const config = getShareFriendConfig(sampleData);
    expect(config).toHaveProperty('title');
    expect(config).toHaveProperty('path', '/pages/home/index');
    expect(config).toHaveProperty('imageUrl', '/images/puzzles/level3.jpg');
  });

  test('title contains level number', () => {
    const config = getShareFriendConfig(sampleData);
    expect(config.title).toContain('第3关');
  });

  test('title contains star rating', () => {
    const config = getShareFriendConfig(sampleData);
    expect(config.title).toContain('⭐⭐⭐');
  });

  test('title contains remaining time', () => {
    const config = getShareFriendConfig(sampleData);
    expect(config.title).toContain('60秒');
  });

  test('uses thumbnailPath as imageUrl', () => {
    const config = getShareFriendConfig({ ...sampleData, thumbnailPath: '/images/puzzles/level1.jpg' });
    expect(config.imageUrl).toBe('/images/puzzles/level1.jpg');
  });

  test('path always points to home page', () => {
    const config = getShareFriendConfig(sampleData);
    expect(config.path).toBe('/pages/home/index');
  });
});

describe('getShareTimelineConfig', () => {
  test('returns correct wx.onShareTimeline config', () => {
    const config = getShareTimelineConfig(sampleData);
    expect(config).toHaveProperty('title');
    expect(config).toHaveProperty('query', '');
    expect(config).toHaveProperty('imageUrl', '/images/puzzles/level3.jpg');
  });

  test('title contains level number, stars, and remaining time', () => {
    const config = getShareTimelineConfig(sampleData);
    expect(config.title).toContain('第3关');
    expect(config.title).toContain('⭐⭐⭐');
    expect(config.title).toContain('60秒');
  });

  test('query is empty string', () => {
    const config = getShareTimelineConfig(sampleData);
    expect(config.query).toBe('');
  });

  test('uses thumbnailPath as imageUrl', () => {
    const config = getShareTimelineConfig({ ...sampleData, thumbnailPath: '/images/puzzles/level5.jpg' });
    expect(config.imageUrl).toBe('/images/puzzles/level5.jpg');
  });

  test('works with 1 star rating', () => {
    const config = getShareTimelineConfig({ ...sampleData, stars: 1 });
    expect(config.title).toContain('⭐');
    expect(config.title).not.toContain('⭐⭐');
  });
});
