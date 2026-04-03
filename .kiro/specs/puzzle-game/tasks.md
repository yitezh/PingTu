# 实现计划：拼图游戏微信小程序

## 概述

基于需求文档和技术设计文档，将拼图游戏微信小程序的实现拆分为增量式编码任务。每个任务在前一个任务基础上构建，确保无孤立代码。使用微信小程序原生框架（wxml/wxss/js），所有关卡数据由 JSON 配置文件驱动。

## 任务

- [x] 1. 项目基础结构与配置层
  - [x] 1.1 创建关卡配置文件和目录结构
    - 创建 `miniprogram/config/levels.json`，包含默认关卡配置数据（示例为10关，但代码不硬编码关卡总数，关卡数量由配置文件的 totalLevels 和 levels 数组决定）
    - 创建 `miniprogram/images/puzzles/` 目录，放入占位图片素材
    - 在 `miniprogram/app.json` 中注册新页面路径：`pages/home/index`、`pages/level-select/index`、`pages/game/index`、`pages/result/index`
    - _需求：12.1, 12.2, 12.3, 10.1, 10.2_

  - [x] 1.2 实现配置校验模块 `miniprogram/utils/level-manager.js`（loadLevelsFromConfig 和 validateConfig）
    - 实现 `validateConfig(configData)` 函数，校验 totalLevels 与 levels 数组长度一致性、关卡序号连续性、各字段合法性（imageRatio、difficulty、gridSize、pieceType、timeLimit、starThresholds），不硬编码关卡总数
    - 实现 `loadLevelsFromConfig(configPath)` 函数，从 JSON 文件加载并解析关卡数据，校验失败时抛出错误
    - _需求：12.4, 12.7, 2.6_

  - [ ]* 1.3 为配置校验编写属性测试
    - **属性 14：配置校验正确性** — validateConfig 对合法配置返回 valid=true，对非法配置返回 valid=false 并包含错误描述
    - **验证需求：12.2, 12.7**

  - [ ]* 1.4 为配置加载编写属性测试
    - **属性 6：配置加载保真性** — loadLevelsFromConfig 返回的 LevelData 各字段与配置文件完全一致，关卡总数等于配置中的 totalLevels（不硬编码具体数值）
    - **验证需求：2.6, 12.4**

- [x] 2. 核心工具模块
  - [x] 2.1 实现难度系统 `miniprogram/utils/difficulty.js`
    - 实现 `getDifficultyConfig(levelsConfig, levelIndex)` 函数，从配置数组中查找指定关卡的难度配置并返回 DifficultyConfig
    - 关卡序号不存在时抛出错误
    - _需求：7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 12.5_

  - [ ]* 2.2 为难度系统编写属性测试
    - **属性 9：难度配置读取正确性** — getDifficultyConfig 返回的配置与配置数据中对应关卡字段完全一致，不依赖硬编码的关卡范围映射
    - **验证需求：7.5, 7.7, 12.5**

  - [x] 2.3 实现体力系统 `miniprogram/utils/stamina.js`
    - 实现 `initStamina()`、`consumeStamina(state)`、`hasStamina(state)` 函数
    - 初始体力值为 5，消耗后减 1，体力为 0 时 hasStamina 返回 false
    - _需求：6.1, 6.2, 6.3, 6.5_

  - [ ]* 2.4 为体力系统编写属性测试
    - **属性 12：体力消耗规则正确性** — 未通关关卡消耗体力减1，已通关关卡（重玩）体力不变
    - **验证需求：6.2, 11.2**

  - [x] 2.5 实现计时器模块 `miniprogram/utils/timer.js`
    - 实现 `createTimer(totalSeconds, onTick, onTimeout)` 函数，返回 TimerInstance（start/pause/resume/stop/getRemaining）
    - 实现时间格式化辅助函数 `formatTime(seconds)` 输出"分:秒"格式
    - _需求：3.1, 3.2, 3.6_

  - [ ]* 2.6 为计时器编写属性测试
    - **属性 7：时间格式化正确性** — formatTime 格式化后解析回的总秒数等于原始值
    - **验证需求：3.2**

  - [x] 2.7 实现星级评分系统 `miniprogram/utils/star-rating.js`
    - 实现 `calculateStars(remainingTime, totalTime, steps, config)` 函数，根据剩余时间占比和步数计算 1-3 星
    - 实现 `updateBestStars(currentBest, newStars)` 函数，返回 max(currentBest, newStars)
    - _需求：8.1, 8.2, 8.3, 8.4, 8.5, 11.4, 11.5_

  - [ ]* 2.8 为星级评分编写属性测试
    - **属性 10：星级评分计算正确性** — calculateStars 返回值在 [1,3] 范围内，且满足时间占比和步数阈值条件
    - **属性 13：最高星级更新正确性** — updateBestStars 返回 max(currentBest, newStars)
    - **验证需求：8.1, 8.3, 8.4, 8.5, 11.4, 11.5**

  - [x] 2.9 实现图片校验器 `miniprogram/utils/image-validator.js`
    - 实现 `validateImage(imagePath)` 函数，校验图片尺寸是否为 750×750 或 750×562
    - 返回 valid、width、height、ratio 信息
    - _需求：4.1, 4.2, 4.3, 4.7, 4.8_

  - [ ]* 2.10 为图片校验编写属性测试
    - **属性 8：图片尺寸校验正确性** — validateImage 对 750×750 返回 '1:1'，对 750×562 返回 '4:3'，其他返回 null
    - **验证需求：4.1, 4.7**

  - [x] 2.11 实现分享控制器 `miniprogram/utils/share.js`
    - 实现 `getShareFriendConfig(data)` 和 `getShareTimelineConfig(data)` 函数
    - 分享配置中包含关卡编号、星级评分、剩余时间信息和原图缩略图封面
    - _需求：9.1, 9.2, 9.3, 9.4, 9.5_

  - [ ]* 2.12 为分享控制器编写属性测试
    - **属性 11：分享配置完整性** — getShareFriendConfig 生成的配置包含关卡编号、星级评分和剩余时间
    - **验证需求：9.3**

- [x] 3. 检查点 - 工具模块验证
  - 确保所有工具模块的测试通过，如有问题请向用户确认。

- [x] 4. 关卡管理与解锁逻辑
  - [x] 4.1 完善 `miniprogram/utils/level-manager.js` 的关卡管理功能
    - 实现 `unlockNextLevel(levels, currentLevel)` 函数，解锁下一关
    - 实现 `recordResult(levels, levelIndex, stars)` 函数，记录通关结果并更新最高星级
    - 实现关卡重置逻辑（每次进入游戏仅解锁第一关）
    - _需求：2.1, 2.2, 2.3, 2.5, 2.7, 11.4, 11.5_

  - [ ]* 4.2 为关卡解锁编写属性测试
    - **属性 5：关卡解锁递进** — unlockNextLevel 后关卡 n+1 解锁（n < totalLevels），其他未解锁关卡状态不变
    - **验证需求：2.3**

- [x] 5. 游戏引擎核心逻辑
  - [x] 5.1 实现图片切割器 `miniprogram/utils/puzzle-cutter.js`
    - 实现 `cutRegular(imagePath, gridSize, ctx)` 函数，将图片切割为 gridSize×gridSize 的规则矩形块
    - 实现 `cutIrregular(imagePath, gridSize, ctx)` 函数，将图片切割为不规则拼图块
    - _需求：1.1, 1.2_

  - [x] 5.2 实现不规则路径生成器 `miniprogram/utils/irregular-path.js`
    - 实现 `generateEdgeMap(gridSize)` 函数，生成边缘凸凹映射表
    - 实现 `generatePiecePath(row, col, gridSize, cellWidth, cellHeight, edgeMap)` 函数，使用贝塞尔曲线生成拼图块裁剪路径
    - _需求：1.2_

  - [ ]* 5.3 为图片切割编写属性测试
    - **属性 1：图片切割块数不变量** — 切割后拼图块数量恰好等于 gridSize × gridSize
    - **验证需求：1.1, 1.2**

  - [x] 5.4 实现游戏引擎 `miniprogram/utils/game-engine.js`
    - 实现 `initGame(imagePath, config)` 函数，初始化游戏状态
    - 实现 `shufflePieces(pieces, pieceType)` 函数，随机打乱拼图块（确保可解且不与原排列相同）
    - 实现 `handleDrop(state, pieceId, dropPosition)` 函数，处理拖拽释放（吸附判定、回弹、步数计数）
    - 实现 `checkCompletion(state)` 函数，判定所有拼图块是否归位
    - _需求：1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.10, 1.11_

  - [ ]* 5.5 为游戏引擎编写属性测试
    - **属性 2：打乱排列可解性** — shufflePieces 打乱后排列不与原排列相同
    - **属性 3：吸附判定正确性** — 距离小于阈值时吸附成功，否则回弹
    - **属性 4：通关判定正确性** — checkCompletion 返回 true 当且仅当所有 isPlaced 为 true
    - **验证需求：1.3, 1.5, 1.6, 1.8, 1.9, 1.10**

- [x] 6. 检查点 - 游戏引擎验证
  - 确保游戏引擎和切割器的测试通过，如有问题请向用户确认。

- [x] 7. 页面实现 - 首页与关卡选择页
  - [x] 7.1 实现首页 `miniprogram/pages/home/`
    - 创建 index.wxml、index.wxss、index.js、index.json
    - 展示游戏标题和"开始游戏"按钮，点击跳转到关卡选择页
    - _需求：2.1_

  - [x] 7.2 实现关卡选择页 `miniprogram/pages/level-select/`
    - 创建 index.wxml、index.wxss、index.js、index.json
    - 从 Level_Config 加载关卡数据，展示配置文件定义的所有关卡的锁定/解锁状态、难度标签、已通关星级、重玩标识
    - 显示当前剩余体力值
    - 已解锁关卡可点击进入（体力>0 或重玩已通关关卡不扣体力）
    - 未解锁关卡点击显示提示
    - 体力为 0 时显示"体力已用完"提示
    - 配置加载失败时显示错误提示并阻止进入游戏
    - _需求：2.1, 2.2, 2.4, 2.5, 2.6, 6.3, 6.4, 7.8, 8.7, 10.3, 11.1, 11.6, 12.4, 12.7_

- [ ] 8. 页面实现 - 游戏页
  - [x] 8.1 实现游戏页基础结构 `miniprogram/pages/game/`
    - 创建 index.wxml、index.wxss、index.js、index.json
    - 使用 Canvas 组件渲染拼图面板
    - 根据 Level_Config 中的 imageRatio 自适应调整 Puzzle_Board 布局（1:1 正方形 / 4:3 矩形）
    - 显示倒计时（分:秒格式）和步数
    - _需求：4.4, 4.5, 4.6, 3.2, 1.11_

  - [x] 8.2 实现原图预览功能
    - 进入关卡后全屏展示原图 3 秒，显示倒计时提示（3、2、1）
    - 预览结束后通过缩小动画将原图移至右上角，叠加半透明模糊遮罩
    - 点击缩略图临时移除遮罩 2 秒后恢复
    - _需求：5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 8.3 实现拖拽交互与 Canvas 渲染
    - 简单/中等难度：规则矩形块在网格内拖拽，正确位置吸附，错误位置回弹
    - 困难难度：不规则块从待选区域拖拽到拼图面板，正确位置吸附，错误位置回弹到待选区
    - 使用 Canvas touch 事件处理拖拽（touchstart/touchmove/touchend）
    - _需求：1.4, 1.5, 1.6, 1.7, 1.8, 1.9_

  - [x] 8.4 实现倒计时与游戏流程控制
    - 预览结束后启动倒计时
    - 剩余时间 < 10 秒时文字变红
    - 时间归零显示失败提示页
    - 暂停/恢复游戏时暂停/恢复计时
    - 通关时停止计时，跳转结果页并传递剩余时间和步数
    - _需求：3.1, 3.3, 3.4, 3.5, 3.6, 1.10_

  - [x] 8.5 实现图片尺寸校验
    - 加载图片时校验尺寸是否符合 Level_Config 中 imageRatio 对应的规格
    - 不符合时拒绝加载，控制台输出包含实际尺寸和期望尺寸的错误日志
    - _需求：4.7, 4.8_

- [x] 9. 页面实现 - 结果页
  - [x] 9.1 实现通关结果页 `miniprogram/pages/result/`
    - 创建 index.wxml、index.wxss、index.js、index.json
    - 显示星级评分（星星图标）、剩余时间、步数详情
    - 提供"分享给好友"和"分享到朋友圈"按钮
    - 提供"重玩本关"和"返回关卡选择"按钮
    - 最后一关（由配置文件定义）通关时显示"恭喜通关全部关卡"祝贺页面
    - _需求：8.6, 9.1, 9.2, 9.6, 10.4_

  - [x] 9.2 实现微信分享功能
    - 调用 wx.shareAppMessage 分享给好友，调用 wx.onShareTimeline 分享到朋友圈
    - 分享卡片包含关卡编号、星级评分、剩余时间和原图缩略图封面
    - 分享失败时显示"分享失败，请重试"提示
    - 其他用户点击分享卡片打开小程序首页
    - _需求：9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [x] 10. 检查点 - 页面集成验证
  - 确保所有页面正常渲染和交互，页面导航流程完整（首页 → 关卡选择 → 游戏 → 结果），如有问题请向用户确认。

- [x] 11. 全局状态管理与页面串联
  - [x] 11.1 更新 `miniprogram/app.js` 全局状态管理
    - 在 App.globalData 中初始化体力状态、关卡数据、会话级进度
    - 每次 onLaunch 重置所有状态（体力值 5、仅解锁第一关、清空通关记录）
    - _需求：6.1, 6.5, 2.2, 2.7_

  - [x] 11.2 串联关卡选择页与游戏页的数据流
    - 关卡选择页传递关卡配置到游戏页
    - 游戏页通关后更新全局关卡数据（解锁下一关、记录星级）
    - 结果页返回关卡选择页时刷新显示
    - 重玩已通关关卡不扣体力，重新打乱拼图布局
    - _需求：2.3, 2.4, 6.2, 11.1, 11.2, 11.3_

- [x] 12. 最终检查点 - 全部功能验证
  - 确保所有测试通过，所有页面功能正常，如有问题请向用户确认。

## 备注

- 标记 `*` 的子任务为可选测试任务，可跳过以加速 MVP 开发
- 每个任务引用了具体的需求编号，确保需求可追溯
- 检查点任务用于增量验证，确保每个阶段的代码质量
- 属性测试验证设计文档中定义的正确性属性
- 所有关卡数据由 `miniprogram/config/levels.json` 配置文件驱动，关卡总数和难度分配均由配置定义，代码中不硬编码任何关卡数量，支持运营免代码更新
