/**
 * 校验图片尺寸并自动检测比例
 * 接受任意尺寸图片，自动判断宽高比
 * @param {string} imagePath - 图片路径
 * @returns {Promise<{valid: boolean, width: number, height: number, ratio: string}>}
 */
function validateImage(imagePath) {
  return new Promise(function (resolve, reject) {
    wx.getImageInfo({
      src: imagePath,
      success: function (res) {
        var width = res.width;
        var height = res.height;

        if (width <= 0 || height <= 0) {
          resolve({ valid: false, width: width, height: height, ratio: null });
          return;
        }

        // 自动检测比例
        var r = width / height;
        var ratio;
        if (Math.abs(r - 1) < 0.05) {
          ratio = '1:1';
        } else if (Math.abs(r - 4 / 3) < 0.05) {
          ratio = '4:3';
        } else {
          // 其他比例也支持，用实际宽高比表示
          ratio = width + ':' + height;
        }

        resolve({ valid: true, width: width, height: height, ratio: ratio });
      },
      fail: function (err) {
        reject(err);
      }
    });
  });
}

module.exports = { validateImage };
