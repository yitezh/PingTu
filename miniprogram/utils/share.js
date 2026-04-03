/**
 * Share_Controller（分享控制器）
 * 生成微信分享配置，包含关卡编号、星级评分、剩余时间和原图缩略图封面
 */

/**
 * 生成星级文本
 * @param {number} stars - 星级评分 (1-3)
 * @returns {string} 星级 emoji 字符串
 */
function formatStars(stars) {
  return '⭐'.repeat(stars);
}

/**
 * 生成分享标题
 * @param {Object} data - 分享数据
 * @returns {string} 分享标题
 */
function buildShareTitle(data) {
  return '拼图闯关 第' + data.levelIndex + '关 ' + formatStars(data.stars) + ' 剩余' + data.remainingTime + '秒';
}

/**
 * 生成分享给好友的配置
 * @param {ShareData} data - 分享数据
 * @returns {Object} wx.shareAppMessage 配置
 */
function getShareFriendConfig(data) {
  return {
    title: buildShareTitle(data),
    path: '/pages/home/index',
    imageUrl: data.thumbnailPath
  };
}

/**
 * 生成分享到朋友圈的配置
 * @param {ShareData} data - 分享数据
 * @returns {Object} wx.onShareTimeline 配置
 */
function getShareTimelineConfig(data) {
  return {
    title: buildShareTitle(data),
    query: '',
    imageUrl: data.thumbnailPath
  };
}

module.exports = {
  getShareFriendConfig,
  getShareTimelineConfig,
  formatStars,
  buildShareTitle
};
