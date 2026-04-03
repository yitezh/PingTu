# 技术设计文档 - 拼图游戏微信小程序

## 概述

本设计文档描述微信小程序拼图游戏的技术架构与实现方案。游戏采用 wxml/wxss/js 原生微信小程序框架开发，核心玩法为拖拽拼图块还原完整图片。支持多关卡（关卡总数由配置文件定义）、三级难度递进（简单、中等、困难，具体网格尺寸和分块类型由配置文件定义）、倒计时、体力系统、星级评分和微信分享。每次进入小程序为全新会话，进度不持久化。所有关卡信息（图片、难度、参数）通过 JSON 配置文件统一管理，支持运营免代码更新。

### 关键设计决策

1. **Canvas 渲染方案**：使用微信小程序 `<canvas>` 组件（2D 上下文）渲染拼图面板，支持高性能拖拽交互和不规则形状裁剪
2. **会话级状态管理**：所有游戏状态存储在 `App.globalData` 和页面 `data` 中，不使用本地存储或云数据库，每次启动重置
3. **不规则拼图块实现**：困难模式使用 Canvas Path2D 裁剪实现凸起/凹槽边缘，基于贝塞尔曲线生成拼图块形状
4. **拖拽吸附机制**：所有难度统一使用拖拽+位置吸附交互，通过距离阈值判定是否吸附到正确位置
5. **关卡配置化**：所有关卡信息（图片路径、难度参数、评分阈值等）通过 `miniprogram/config/levels.json` 配置文件定义，Difficulty_System 和 Level_Manager 从配置文件读取数据，不再硬编码。图片素材统一存放在 `miniprogram/images/puzzles/` 目录下，与配置文件配合管理，方便运营更新

## 架构

### 整体架构图

```mermaid
graph TB
    subgraph Pages["页面层"]
        Home["首页<br/>pages/home"]
        LevelSelect["关卡选择页<br/>pages/level-select"]
        GamePlay["游戏页<br/>pages/game"]
        Result["结果页<br/>pages/result"]
    end

    subgraph Config["配置层"]
        LevelsJSON["levels.json<br/>关卡配置文件"]
        PuzzleImages["images/puzzles/<br/>拼图图片素材"]
    end

    subgraph Modules["逻辑模块层"]
        GameEngine["Game_Engine<br/>游戏引擎"]
        LevelManager["Level_Manager<br/>关卡管理器"]
        DifficultySystem["Difficulty_System<br/>难度系统"]
        Timer["Timer<br/>计时器"]
        StaminaSystem["Stamina_System<br/>体力系统"]
        StarRating["Star_Rating<br/>评分系统"]
        PreviewController["Preview_Controller<br/>预览控制器"]
        ShareController["Share_Controller<br/>分享控制器"]
        ReplaySystem["Replay_System<br/>重玩系统"]
    end

    subgraph Utils["工具层"]
        PuzzleCutter["PuzzleCutter<br/>图片切割器"]
        IrregularPath["IrregularPathGen<br/>不规则路径生成"]
        ImageValidator["ImageValidator<br/>图片校验"]
    end

    Home --> LevelSelect
    LevelSelect --> GamePlay
    GamePlay --> Result
    Result --> LevelSelect

    GamePlay --> GameEngine
    GamePlay --> Timer
    GamePlay --> PreviewController
    LevelSelect --> LevelManager
    LevelSelect --> StaminaSystem
    LevelSelect --> DifficultySystem
    LevelManager --> LevelsJSON
    LevelManager --> DifficultySystem
    DifficultySystem --> LevelsJSON
    GameEngine --> PuzzleCutter
    GameEngine --> PuzzleImages
    PuzzleCutter --> IrregularPath
    PuzzleCutter --> ImageValidator
    Result --> StarRating
    Result --> ShareController
    Result --> ReplaySystem
```

### 页面导航流程

```mermaid
stateDiagram-v2
    [*] --> 首页
    首页 --> 关卡选择页: 开始游戏
    关卡选择页 --> 游戏页: 选择已解锁关卡(体力>0)
    游戏页 --> 原图预览: 进入关卡
    原图预览 --> 拼图游戏: 3秒预览结束
    拼图游戏 --> 通关结果页: 拼图完成
    拼图游戏 --> 失败提示页: 时间耗尽
    通关结果页 --> 关卡选择页: 返回
    通关结果页 --> 游戏页: 重玩本关
    失败提示页 --> 关卡选择页: 返回
    关卡选择页 --> 游戏页: 重玩已通关关卡(不扣体力)
```

## 组件与接口

### 1. Difficulty_System（难度系统）

文件：`miniprogram/utils/difficulty.js`

```javascript
/**
 * 从配置数据中获取指定关卡的难度配置
 * @param {Array<LevelConfigItem>} levelsConfig - 从 levels.json 加载的关卡配置数组
 * @param {number} levelIndex - 关卡序号 (从1开始)
 * @returns {DifficultyConfig}
 * @throws {Error} 当 levelIndex 在配置中不存在时抛出错误
 */
function getDifficultyConfig(levelsConfig, levelIndex) {}

/**
 * @typedef {Object} DifficultyConfig
 * @property {'easy'|'medium'|'hard'} difficulty - 难度等级
 * @property {string} difficultyLabel - 难度中文标签
 * @property {number} gridSize - 网格尺寸 (3/4/5)
 * @property {'regular'|'irregular'} pieceType - 分块类型
 * @property {number} timeLimit - 倒计时秒数
 * @property {Object} starThresholds - 星级评分阈值
 * @property {number} starThresholds.excellentSteps - 3星步数上限
 * @property {number} starThresholds.goodSteps - 2星步数上限
 */
```

### 2. Game_Engine（游戏引擎）

文件：`miniprogram/utils/game-engine.js`

```javascript
/**
 * 初始化拼图游戏
 * @param {string} imagePath - 原图路径
 * @param {DifficultyConfig} config - 难度配置
 * @returns {GameState}
 */
function initGame(imagePath, config) {}

/**
 * 处理拼图块拖拽结束
 * @param {GameState} state - 当前游戏状态
 * @param {number} pieceId - 拖拽的拼图块ID
 * @param {Position} dropPosition - 放下位置
 * @returns {DragResult}
 */
function handleDrop(state, pieceId, dropPosition) {}

/**
 * 检查是否所有拼图块都在正确位置
 * @param {GameState} state - 当前游戏状态
 * @returns {boolean}
 */
function checkCompletion(state) {}

/**
 * 打乱拼图块排列（确保可解）
 * @param {Array<PuzzlePiece>} pieces - 拼图块数组
 * @param {'regular'|'irregular'} pieceType - 分块类型
 * @returns {Array<PuzzlePiece>}
 */
function shufflePieces(pieces, pieceType) {}
```

### 3. PuzzleCutter（图片切割器）

文件：`miniprogram/utils/puzzle-cutter.js`

```javascript
/**
 * 将图片切割为规则矩形拼图块
 * @param {string} imagePath - 图片路径
 * @param {number} gridSize - 网格尺寸
 * @param {CanvasContext} ctx - Canvas上下文
 * @returns {Array<RegularPiece>}
 */
function cutRegular(imagePath, gridSize, ctx) {}

/**
 * 将图片切割为不规则拼图块
 * @param {string} imagePath - 图片路径
 * @param {number} gridSize - 网格尺寸
 * @param {CanvasContext} ctx - Canvas上下文
 * @returns {Array<IrregularPiece>}
 */
function cutIrregular(imagePath, gridSize, ctx) {}
```

### 4. IrregularPathGen（不规则路径生成器）

文件：`miniprogram/utils/irregular-path.js`

```javascript
/**
 * 为网格中的一个单元格生成不规则拼图块的裁剪路径
 * 每条边随机生成凸起或凹槽（边缘边为直线）
 * @param {number} row - 行索引
 * @param {number} col - 列索引
 * @param {number} gridSize - 网格尺寸
 * @param {number} cellWidth - 单元格宽度
 * @param {number} cellHeight - 单元格高度
 * @param {Array<Array<Object>>} edgeMap - 边缘凸凹映射表（确保相邻块互补）
 * @returns {Path2D}
 */
function generatePiecePath(row, col, gridSize, cellWidth, cellHeight, edgeMap) {}

/**
 * 生成整个网格的边缘凸凹映射表
 * @param {number} gridSize - 网格尺寸
 * @returns {EdgeMap} - 水平边和垂直边的凸凹信息
 */
function generateEdgeMap(gridSize) {}
```

### 5. Level_Manager（关卡管理器）

文件：`miniprogram/utils/level-manager.js`

```javascript
/**
 * 从配置文件加载并初始化关卡数据
 * @param {string} configPath - 配置文件路径，默认 '/config/levels.json'
 * @returns {Promise<Array<LevelData>>}
 * @throws {Error} 当配置文件加载失败或格式不合法时抛出错误
 */
function loadLevelsFromConfig(configPath) {}

/**
 * 校验配置文件数据的合法性
 * @param {Object} configData - 从 JSON 解析的原始配置数据
 * @returns {{valid: boolean, errors: Array<string>}}
 */
function validateConfig(configData) {}

/**
 * 解锁下一关
 * @param {Array<LevelData>} levels - 关卡数据
 * @param {number} currentLevel - 当前通关的关卡序号
 * @returns {Array<LevelData>}
 */
function unlockNextLevel(levels, currentLevel) {}

/**
 * 记录关卡通关结果
 * @param {Array<LevelData>} levels - 关卡数据
 * @param {number} levelIndex - 关卡序号
 * @param {number} stars - 获得星数
 * @returns {Array<LevelData>}
 */
function recordResult(levels, levelIndex, stars) {}
```

### 6. Timer（计时器）

文件：`miniprogram/utils/timer.js`

```javascript
/**
 * 创建计时器实例
 * @param {number} totalSeconds - 总秒数
 * @param {Function} onTick - 每秒回调 (remainingSeconds) => void
 * @param {Function} onTimeout - 超时回调
 * @returns {TimerInstance}
 */
function createTimer(totalSeconds, onTick, onTimeout) {}

/**
 * @typedef {Object} TimerInstance
 * @property {Function} start - 开始计时
 * @property {Function} pause - 暂停计时
 * @property {Function} resume - 恢复计时
 * @property {Function} stop - 停止计时
 * @property {Function} getRemaining - 获取剩余秒数
 */
```

### 7. Stamina_System（体力系统）

文件：`miniprogram/utils/stamina.js`

```javascript
/**
 * 初始化体力值
 * @returns {StaminaState}
 */
function initStamina() {}

/**
 * 消耗体力
 * @param {StaminaState} state - 当前体力状态
 * @returns {StaminaState}
 */
function consumeStamina(state) {}

/**
 * 检查是否有足够体力
 * @param {StaminaState} state - 当前体力状态
 * @returns {boolean}
 */
function hasStamina(state) {}
```

### 8. Star_Rating（评分系统）

文件：`miniprogram/utils/star-rating.js`

```javascript
/**
 * 计算星级评分
 * @param {number} remainingTime - 剩余时间（秒）
 * @param {number} totalTime - 总时间（秒）
 * @param {number} steps - 已移动步数
 * @param {DifficultyConfig} config - 难度配置（含评分阈值）
 * @returns {number} 1-3 星
 */
function calculateStars(remainingTime, totalTime, steps, config) {}

/**
 * 更新关卡最高星级
 * @param {number} currentBest - 当前最高星级
 * @param {number} newStars - 新获得星级
 * @returns {number} 更新后的最高星级
 */
function updateBestStars(currentBest, newStars) {}
```

### 9. Share_Controller（分享控制器）

文件：`miniprogram/utils/share.js`

```javascript
/**
 * 生成分享给好友的配置
 * @param {ShareData} data - 分享数据
 * @returns {Object} wx.shareAppMessage 配置
 */
function getShareFriendConfig(data) {}

/**
 * 生成分享到朋友圈的配置
 * @param {ShareData} data - 分享数据
 * @returns {Object} wx.onShareTimeline 配置
 */
function getShareTimelineConfig(data) {}
```

### 10. ImageValidator（图片校验器）

文件：`miniprogram/utils/image-validator.js`

```javascript
/**
 * 校验图片尺寸是否符合规格
 * @param {string} imagePath - 图片路径
 * @returns {Promise<{valid: boolean, width: number, height: number, ratio: '1:1'|'4:3'|null}>}
 */
function validateImage(imagePath) {}
```

## 数据模型

### LevelConfigItem（关卡配置项 — levels.json 中的单个关卡）

配置文件路径：`miniprogram/config/levels.json`

> 注：以下为默认示例配置（10关），实际关卡数量由配置文件中的 `totalLevels` 和 `levels` 数组定义，代码不硬编码关卡总数。

```json
{
  "totalLevels": 10,
  "levels": [
    {
      "level": 1,
      "image": "images/puzzles/level1.jpg",
      "imageRatio": "1:1",
      "difficulty": "easy",
      "difficultyLabel": "简单",
      "gridSize": 3,
      "pieceType": "regular",
      "timeLimit": 120,
      "starThresholds": {
        "excellentSteps": 12,
        "goodSteps": 20
      }
    },
    {
      "level": 2,
      "image": "images/puzzles/level2.jpg",
      "imageRatio": "4:3",
      "difficulty": "easy",
      "difficultyLabel": "简单",
      "gridSize": 3,
      "pieceType": "regular",
      "timeLimit": 120,
      "starThresholds": {
        "excellentSteps": 12,
        "goodSteps": 20
      }
    }
  ]
}
```

对应的 JavaScript 类型定义：

```javascript
/**
 * @typedef {Object} LevelsConfig
 * @property {number} totalLevels - 关卡总数
 * @property {Array<LevelConfigItem>} levels - 关卡配置列表
 */

/**
 * @typedef {Object} LevelConfigItem
 * @property {number} level - 关卡序号（从1开始，必须连续）
 * @property {string} image - 图片相对路径（相对于 miniprogram/ 目录）
 * @property {'1:1'|'4:3'} imageRatio - 图片宽高比
 * @property {'easy'|'medium'|'hard'} difficulty - 难度等级
 * @property {string} difficultyLabel - 难度中文标签
 * @property {number} gridSize - 网格尺寸 (3/4/5)
 * @property {'regular'|'irregular'} pieceType - 分块类型
 * @property {number} timeLimit - 倒计时秒数（正整数）
 * @property {Object} starThresholds - 星级评分阈值
 * @property {number} starThresholds.excellentSteps - 3星步数上限（正整数）
 * @property {number} starThresholds.goodSteps - 2星步数上限（正整数，必须 > excellentSteps）
 */
```

### 配置文件校验规则

| 校验项 | 规则 | 错误处理 |
|--------|------|---------|
| totalLevels | 正整数，与 levels 数组长度一致 | 加载失败，提示配置错误 |
| level | 从1开始的连续正整数 | 加载失败，提示关卡序号不连续 |
| image | 非空字符串，文件必须存在 | 加载失败，提示图片路径无效 |
| imageRatio | 仅允许 "1:1" 或 "4:3" | 加载失败，提示比例值非法 |
| difficulty | 仅允许 "easy"、"medium"、"hard" | 加载失败，提示难度值非法 |
| gridSize | 正整数（通常 3/4/5） | 加载失败，提示网格尺寸非法 |
| pieceType | 仅允许 "regular" 或 "irregular" | 加载失败，提示分块类型非法 |
| timeLimit | 正整数 | 加载失败，提示倒计时非法 |
| starThresholds | excellentSteps < goodSteps，均为正整数 | 加载失败，提示阈值配置非法 |

### GameState（游戏状态）

```javascript
{
  levelIndex: 1,              // 关卡序号（来自配置）
  imagePath: '',              // 原图路径（来自配置）
  config: {},                 // DifficultyConfig（来自配置）
  pieces: [],                 // Array<PuzzlePiece>
  steps: 0,                   // 已操作步数
  isCompleted: false,         // 是否通关
  isPaused: false             // 是否暂停
}
```

### PuzzlePiece（拼图块）

```javascript
{
  id: 0,                      // 拼图块唯一ID
  correctRow: 0,              // 正确行位置
  correctCol: 0,              // 正确列位置
  currentX: 0,                // 当前X坐标（像素）
  currentY: 0,                // 当前Y坐标（像素）
  isPlaced: false,            // 是否已放置到正确位置
  type: 'regular',            // 'regular' | 'irregular'
  clipPath: null,             // 不规则块的裁剪路径 (Path2D, 仅困难模式)
  imageData: null             // 该块对应的图片数据
}
```

### LevelData（关卡运行时数据 — 由 LevelConfigItem 加载后扩展运行时状态）

```javascript
{
  index: 1,                   // 关卡序号（来自配置 level 字段）
  imagePath: '',              // 图片路径（来自配置 image 字段）
  imageRatio: '1:1',          // 图片比例（来自配置 imageRatio 字段）
  difficulty: 'easy',         // 难度等级（来自配置 difficulty 字段）
  difficultyLabel: '简单',    // 难度中文标签（来自配置 difficultyLabel 字段）
  gridSize: 3,                // 网格尺寸（来自配置 gridSize 字段）
  pieceType: 'regular',       // 分块类型（来自配置 pieceType 字段）
  timeLimit: 120,             // 倒计时秒数（来自配置 timeLimit 字段）
  starThresholds: {           // 评分阈值（来自配置 starThresholds 字段）
    excellentSteps: 12,
    goodSteps: 20
  },
  isUnlocked: false,          // 是否已解锁（运行时状态）
  isCompleted: false,         // 是否已通关（运行时状态）
  bestStars: 0                // 最高星级 0-3（运行时状态）
}
```

### StaminaState（体力状态）

```javascript
{
  current: 5,                 // 当前体力值
  max: 5                      // 最大体力值
}
```

### ShareData（分享数据）

```javascript
{
  levelIndex: 1,              // 关卡编号
  stars: 3,                   // 星级评分
  remainingTime: 60,          // 剩余时间（秒）
  steps: 15,                  // 步数
  thumbnailPath: ''           // 原图缩略图路径
}
```

### DifficultyConfig 默认配置参考表

> 注：以下仅为默认配置示例，实际关卡总数、难度分配和各项参数均由 `miniprogram/config/levels.json` 配置文件定义，代码中不硬编码任何关卡数量或难度映射规则。运营者可自由调整关卡数量和参数。

| 难度 | 示例关卡范围 | 网格尺寸 | 分块类型 | 倒计时(秒) | 3星步数上限 | 2星步数上限 |
|------|------------|---------|---------|-----------|-----------|-----------|
| 简单 | 1-3 | 3×3 | regular | 120 | 12 | 20 |
| 中等 | 4-6 | 4×4 | regular | 180 | 25 | 40 |
| 困难 | 7-10 | 5×5 | irregular | 300 | 40 | 65 |


## 正确性属性

*属性是一种在系统所有有效执行中都应成立的特征或行为——本质上是对系统应做什么的形式化陈述。属性是人类可读规格说明与机器可验证正确性保证之间的桥梁。*

### 属性 1：图片切割块数不变量

*对于任意*有效的图片尺寸和网格尺寸 gridSize，无论分块类型是 regular 还是 irregular，切割后生成的拼图块数量应恰好等于 gridSize × gridSize。

**验证需求：1.1, 1.2**

### 属性 2：打乱排列可解性

*对于任意*拼图块数组和网格尺寸，经过 shufflePieces 打乱后的排列，其逆序数的奇偶性应满足可解条件（对于标准滑动拼图，逆序数为偶数；对于拖拽拼图，任意排列均可解，但打乱后的排列不应与原始排列相同）。

**验证需求：1.3**

### 属性 3：吸附判定正确性

*对于任意*拼图块和任意拖拽释放位置，当释放位置与该块正确位置的距离小于吸附阈值时，handleDrop 应返回吸附成功结果；当距离大于等于吸附阈值时，应返回吸附失败结果且拼图块回到拖拽前位置。

**验证需求：1.5, 1.6, 1.8, 1.9**

### 属性 4：通关判定正确性

*对于任意*游戏状态，checkCompletion 返回 true 当且仅当所有拼图块的 isPlaced 属性均为 true。

**验证需求：1.10**

### 属性 5：关卡解锁递进

*对于任意*关卡序号 n（1 ≤ n < totalLevels），对关卡 n 执行 unlockNextLevel 后，关卡 n+1 的 isUnlocked 应为 true，且其他未解锁关卡的状态不变。

**验证需求：2.3**

### 属性 6：配置加载保真性

*对于任意*合法的 levels.json 配置数据，loadLevelsFromConfig 返回的 LevelData 数组中，每个关卡的 imagePath、imageRatio、difficulty、difficultyLabel、gridSize、pieceType、timeLimit、starThresholds 应与配置文件中对应关卡的字段值完全一致，且返回的关卡总数等于配置中的 totalLevels（不硬编码具体数值）。

**验证需求：2.6, 12.4**

### 属性 7：时间格式化正确性

*对于任意*非负整数秒数 s，格式化为"分:秒"后，解析回的总秒数应等于原始值 s（即格式化是一个保持信息的变换）。

**验证需求：3.2**

### 属性 8：图片尺寸校验正确性

*对于任意*图片宽度 w 和高度 h，validateImage 返回 valid=true 当且仅当 (w=750, h=750) 或 (w=750, h=562)；返回的 ratio 值应与尺寸对应（750×750 → '1:1'，750×562 → '4:3'，其他 → null）。

**验证需求：4.1, 4.7**

### 属性 9：难度配置读取正确性

*对于任意*合法的 levels.json 配置数据和任意有效关卡序号 n（1 ≤ n ≤ totalLevels），getDifficultyConfig(levelsConfig, n) 返回的 DifficultyConfig 中的 difficulty、gridSize、pieceType、timeLimit、starThresholds 应与配置数据中第 n 关的对应字段值完全一致，不依赖任何硬编码的关卡范围映射。

**验证需求：7.5, 7.7, 12.5**

### 属性 10：星级评分计算正确性

*对于任意*剩余时间 remainingTime、总时间 totalTime 和步数 steps，calculateStars 的返回值应满足：当 remainingTime/totalTime ≥ 0.6 且 steps ≤ excellentSteps 时返回 3；当 remainingTime/totalTime ≥ 0.3 且 steps ≤ goodSteps 时返回 2；否则返回 1。返回值始终在 [1, 3] 范围内。

**验证需求：8.1, 8.3, 8.4, 8.5**

### 属性 11：分享配置完整性

*对于任意*有效的 ShareData 对象，getShareFriendConfig 生成的分享配置中应包含关卡编号、星级评分和剩余时间信息。

**验证需求：9.3**

### 属性 12：体力消耗规则正确性

*对于任意*体力状态和关卡，若关卡未通关则 consumeStamina 后体力值减1；若关卡已通关（重玩），则体力值不变。

**验证需求：6.2, 11.2**

### 属性 13：最高星级更新正确性

*对于任意*当前最高星级 currentBest（0-3）和新获得星级 newStars（1-3），updateBestStars 返回值应等于 max(currentBest, newStars)。

**验证需求：11.4, 11.5**

### 属性 14：配置校验正确性

*对于任意*配置数据对象，validateConfig 返回 valid=true 当且仅当：totalLevels 为正整数且等于 levels 数组长度、所有关卡序号从1开始连续递增、每个关卡的 image 为非空字符串、imageRatio 为 "1:1" 或 "4:3"、difficulty 为 "easy"/"medium"/"hard"、gridSize 为正整数、pieceType 为 "regular" 或 "irregular"、timeLimit 为正整数、starThresholds.excellentSteps < starThresholds.goodSteps 且均为正整数。对于任意不满足上述条件的配置数据，validateConfig 应返回 valid=false 并包含具体错误描述。

**验证需求：12.2, 12.7**

## 错误处理

### 配置文件错误

| 错误场景 | 处理方式 |
|---------|---------|
| levels.json 文件不存在或无法读取 | 显示"关卡配置加载失败"错误提示，阻止进入游戏 |
| levels.json 格式不合法（非有效 JSON） | 显示"关卡配置格式错误"提示，阻止进入游戏 |
| 配置中 totalLevels 与 levels 数组长度不一致 | 显示"关卡配置数据不一致"提示，阻止进入游戏 |
| 配置中关卡序号不连续或缺失 | 显示"关卡序号配置错误"提示，阻止进入游戏 |
| 配置中字段值不合法（如 difficulty 不在允许范围内） | 显示具体字段错误信息，阻止进入游戏 |
| 配置中 starThresholds.excellentSteps ≥ goodSteps | 显示"评分阈值配置错误"提示，阻止进入游戏 |

### 图片加载错误

| 错误场景 | 处理方式 |
|---------|---------|
| 配置中指定的图片路径不存在 | 显示"关卡图片缺失"错误提示，提示运营者检查配置 |
| 图片尺寸不符合配置中 imageRatio 对应的规格 | 控制台输出错误日志（含实际尺寸和期望尺寸），显示错误提示 |
| 图片加载失败（网络/文件错误） | 显示加载失败提示，允许玩家重试 |

### 游戏交互错误

| 错误场景 | 处理方式 |
|---------|---------|
| 体力值为0时尝试进入关卡 | 显示"体力已用完"提示，阻止进入 |
| 选择未解锁关卡 | 显示"需先通过前置关卡"提示 |
| Canvas 渲染异常 | 捕获异常，显示错误提示并提供重试选项 |

### 分享错误

| 错误场景 | 处理方式 |
|---------|---------|
| wx.shareAppMessage 调用失败 | 显示"分享失败，请重试"提示 |
| wx.onShareTimeline 调用失败 | 显示"分享失败，请重试"提示 |

## 测试策略

### 单元测试

使用微信小程序开发者工具内置的测试框架或 miniprogram-simulate 进行单元测试。

重点覆盖以下模块：

- **difficulty.js**: 验证 getDifficultyConfig 从配置数据中正确读取各关卡配置（示例测试）
- **star-rating.js**: 验证边界条件下的评分计算（如恰好60%/30%时间、恰好等于步数阈值）
- **stamina.js**: 验证初始化、消耗、边界（体力为0）行为
- **timer.js**: 验证格式化输出、暂停/恢复、超时回调
- **level-manager.js**: 验证配置加载、校验、解锁、重置逻辑
- **image-validator.js**: 验证有效/无效尺寸的判定
- **game-engine.js**: 验证 checkCompletion 在各种状态下的判定
- **share.js**: 验证分享配置包含必要字段

### 属性测试

使用 fast-check 库进行属性测试（通过 npm 安装后在测试环境中使用）。每个属性测试至少运行 100 次迭代。

每个属性测试需标注对应的设计文档属性：

```javascript
// Feature: puzzle-game, Property 1: 图片切割块数不变量
// Feature: puzzle-game, Property 2: 打乱排列可解性
// Feature: puzzle-game, Property 3: 吸附判定正确性
// Feature: puzzle-game, Property 4: 通关判定正确性
// Feature: puzzle-game, Property 5: 关卡解锁递进
// Feature: puzzle-game, Property 6: 配置加载保真性
// Feature: puzzle-game, Property 7: 时间格式化正确性
// Feature: puzzle-game, Property 8: 图片尺寸校验正确性
// Feature: puzzle-game, Property 9: 难度配置读取正确性
// Feature: puzzle-game, Property 10: 星级评分计算正确性
// Feature: puzzle-game, Property 11: 分享配置完整性
// Feature: puzzle-game, Property 12: 体力消耗规则正确性
// Feature: puzzle-game, Property 13: 最高星级更新正确性
// Feature: puzzle-game, Property 14: 配置校验正确性
```

### 集成测试

- 微信分享 API 调用（wx.shareAppMessage, wx.onShareTimeline）
- Canvas 渲染与拖拽交互的端到端流程
- 页面导航流程（首页 → 关卡选择 → 游戏 → 结果）

### 手动测试

- 不规则拼图块的视觉效果和拖拽手感
- 预览动画的流畅度
- 不同屏幕尺寸下的布局适配
- 模糊遮罩的视觉效果
