# 需求文档

## 简介

本文档定义了微信小程序拼图游戏的功能需求。该游戏是一个拼图游戏，所有难度均采用拖拽+位置吸附的交互方式，简单和中等难度使用规则矩形拼图块，困难难度引入不规则形状拼图块。游戏支持多关卡、倒计时、难度递进、每日体力限制等机制。每次进入小程序都是全新状态，关卡随机生成。用户进入关卡后先预览原图，随后原图缩小至角落并添加模糊遮罩，玩家通过拖拽拼图块到正确位置来还原完整图片以通关。

## 术语表

- **Puzzle_Game（拼图游戏）**: 微信小程序拼图游戏应用的整体系统
- **Game_Engine（游戏引擎）**: 负责拼图核心逻辑的模块，包括拼图块生成、移动判定、完成判定
- **Level_Manager（关卡管理器）**: 负责关卡生成、选择和会话内进度管理的模块
- **Timer（计时器）**: 负责倒计时逻辑的模块
- **Preview_Controller（预览控制器）**: 负责原图预览展示及缩小动画的模块
- **Stamina_System（体力系统）**: 负责会话级体力值管理的模块
- **Difficulty_System（难度系统）**: 负责根据关卡配置数据提供难度参数的模块，包括网格尺寸、分块类型和倒计时时长
- **Level_Config（关卡配置）**: 以 JSON 配置文件形式定义所有关卡信息的数据源，包含关卡序号、图片路径、难度等级、网格尺寸、分块类型、倒计时时长、评分阈值等，便于运营更新
- **Puzzle_Board（拼图面板）**: 拼图游戏的主要交互区域，包含所有拼图块
- **Puzzle_Piece（拼图块）**: 原图被切割后的单个图片块，在简单和中等难度下为等大矩形块，在困难难度下为不规则形状块
- **Irregular_Piece（不规则拼图块）**: 困难难度下使用的非等大矩形拼图块，形状类似传统拼图，带有凸起和凹槽的边缘，需要通过拖拽放置到正确位置
- **Regular_Piece（规则拼图块）**: 简单和中等难度下使用的等大矩形拼图块，通过拖拽操作移动到正确网格位置附近后自动吸附对齐
- **Original_Image（原图）**: 用于拼图的完整原始图片
- **Thumbnail（缩略图）**: 缩小后显示在角落的原图，带有模糊遮罩层
- **Star_Rating（星级评分）**: 通关后根据剩余时间和步数计算的评分，分为 1 星、2 星、3 星三个等级
- **Share_Controller（分享控制器）**: 负责调用微信原生分享 API 将通关成绩分享到微信好友或朋友圈的模块
- **Replay_System（重玩系统）**: 负责管理玩家在同一会话内重玩已通关关卡的模块

## 需求

### 需求 1：拼图游戏核心玩法

**用户故事：** 作为玩家，我希望能够通过操作拼图块来还原完整图片，以获得拼图游戏的乐趣。

#### 验收标准

1. WHEN 玩家进入一个简单或中等难度的关卡, THE Game_Engine SHALL 将 Original_Image 按照 Difficulty_System 配置的网格尺寸切割为等大的 Regular_Piece 集合
2. WHEN 玩家进入一个困难难度的关卡, THE Game_Engine SHALL 将 Original_Image 按照 Difficulty_System 配置切割为带有凸起和凹槽边缘的 Irregular_Piece 集合
3. THE Game_Engine SHALL 随机打乱 Puzzle_Piece 的排列顺序，并确保打乱后的排列存在可解的还原路径
4. WHILE 关卡为简单或中等难度, THE Game_Engine SHALL 将所有 Regular_Piece 随机打乱后放置在 Puzzle_Board 的网格区域内
5. WHILE 关卡为简单或中等难度, WHEN 玩家拖拽一个 Regular_Piece 到其正确网格位置附近, THE Game_Engine SHALL 将该 Regular_Piece 自动吸附对齐到该网格位置
6. WHILE 关卡为简单或中等难度, WHEN 玩家拖拽一个 Regular_Piece 到非正确网格位置, THE Game_Engine SHALL 将该 Regular_Piece 返回其拖拽前的位置
7. WHILE 关卡为困难难度, THE Game_Engine SHALL 将所有 Irregular_Piece 随机散落在 Puzzle_Board 下方的待选区域
8. WHILE 关卡为困难难度, WHEN 玩家拖拽一个 Irregular_Piece 到 Puzzle_Board 上的正确位置附近, THE Game_Engine SHALL 将该 Irregular_Piece 自动吸附到正确位置
9. WHILE 关卡为困难难度, WHEN 玩家拖拽一个 Irregular_Piece 到 Puzzle_Board 上的非正确位置, THE Game_Engine SHALL 将该 Irregular_Piece 返回待选区域
10. WHEN 所有 Puzzle_Piece 回到正确位置, THE Game_Engine SHALL 判定当前关卡通关，并显示通关结果页面
11. THE Game_Engine SHALL 在 Puzzle_Board 上方显示当前已操作的步数

### 需求 2：关卡机制

**用户故事：** 作为玩家，我希望有多个关卡可以挑战，以保持游戏的新鲜感和持续的挑战性。

#### 验收标准

1. THE Level_Manager SHALL 提供关卡选择页面，展示所有关卡及其锁定/解锁状态
2. WHEN 玩家进入游戏, THE Level_Manager SHALL 仅解锁第一个关卡，其余关卡为锁定状态
3. WHEN 玩家通过当前关卡, THE Level_Manager SHALL 在本次游戏会话中自动解锁下一个关卡
4. WHEN 玩家选择一个已解锁的关卡, THE Level_Manager SHALL 从 Level_Config 中读取该关卡的完整配置（包括图片路径、图片比例、网格尺寸、分块类型、倒计时时长和评分阈值），并加载对应的 Original_Image
5. WHEN 玩家选择一个未解锁的关卡, THE Level_Manager SHALL 显示提示信息，告知玩家需先通过前置关卡
6. WHEN 玩家进入游戏, THE Level_Manager SHALL 从 Level_Config 配置文件中加载并解析所有关卡数据，关卡列表、关卡总数、每关的图片路径和图片比例均由配置文件定义，不再使用硬编码或随机分配
7. WHEN 玩家重新进入游戏, THE Level_Manager SHALL 重置所有关卡进度，玩家从第一个关卡重新开始

### 需求 3：倒计时机制

**用户故事：** 作为玩家，我希望每个关卡有时间限制，以增加游戏的紧迫感和挑战性。

#### 验收标准

1. WHEN 原图预览结束且拼图游戏开始, THE Timer SHALL 从 Difficulty_System 配置的倒计时时长开始倒数
2. WHILE 游戏进行中, THE Timer SHALL 在 Puzzle_Board 上方以"分:秒"格式实时显示剩余时间
3. WHEN 剩余时间小于 10 秒, THE Timer SHALL 将倒计时文字颜色变为红色以提醒玩家
4. WHEN 剩余时间归零, THE Timer SHALL 停止游戏并显示"时间到"的失败提示页面
5. WHEN 玩家在倒计时归零前完成拼图, THE Timer SHALL 停止计时并在通关结果页面显示剩余时间
6. WHEN 玩家暂停游戏, THE Timer SHALL 暂停倒计时，恢复游戏后继续计时

### 需求 4：图片比例支持

**用户故事：** 作为游戏运营者，我希望拼图支持 1:1 和 4:3 两种图片比例，以适配不同类型的图片素材。

#### 验收标准

1. THE Game_Engine SHALL 支持 1:1 和 4:3 两种宽高比的 Original_Image，具体比例由 Level_Config 中每个关卡的 imageRatio 字段定义
2. THE Game_Engine SHALL 要求 1:1 比例的 Original_Image 尺寸为 750×750 像素
3. THE Game_Engine SHALL 要求 4:3 比例的 Original_Image 尺寸为 750×562 像素
4. WHEN 加载 1:1 比例的 Original_Image, THE Game_Engine SHALL 将 Puzzle_Board 渲染为正方形区域
5. WHEN 加载 4:3 比例的 Original_Image, THE Game_Engine SHALL 将 Puzzle_Board 渲染为 4:3 比例的矩形区域
6. THE Game_Engine SHALL 根据 Level_Config 中指定的图片比例自适应调整 Puzzle_Board 在屏幕中的布局，确保完整显示且不变形
7. WHEN 加载的 Original_Image 尺寸不符合 Level_Config 中 imageRatio 字段所对应的规格, THE Game_Engine SHALL 拒绝加载该图片并在控制台输出包含实际尺寸和期望尺寸的错误日志
8. IF Level_Config 中某关卡指定的图片尺寸不符合其 imageRatio 对应的规格, THEN THE Level_Manager SHALL 在加载时报错并提示运营者检查配置文件

### 需求 5：原图预览机制

**用户故事：** 作为玩家，我希望在拼图开始前能看到完整的原图，以便记忆图片内容来辅助拼图。

#### 验收标准

1. WHEN 玩家进入关卡, THE Preview_Controller SHALL 全屏展示该关卡的 Original_Image，持续 3 秒
2. WHILE 原图预览展示中, THE Preview_Controller SHALL 在画面上显示倒计时提示（如"3、2、1"），告知玩家预览即将结束
3. WHEN 预览倒计时结束, THE Preview_Controller SHALL 通过缩小动画将 Original_Image 移动到 Puzzle_Board 区域的右上角
4. WHILE 游戏进行中, THE Preview_Controller SHALL 在右上角持续显示 Thumbnail，并在 Thumbnail 上叠加半透明模糊遮罩层
5. WHEN 玩家点击 Thumbnail, THE Preview_Controller SHALL 临时移除模糊遮罩层，展示清晰的 Thumbnail，持续 2 秒后恢复模糊遮罩

### 需求 6：每日体力限制系统

**用户故事：** 作为游戏运营者，我希望限制玩家每次打开游戏的游戏次数，以控制游戏节奏。

#### 验收标准

1. WHEN 玩家进入游戏, THE Stamina_System SHALL 初始化体力值为 5 点
2. WHEN 玩家开始一个关卡, THE Stamina_System SHALL 扣除 1 点体力
3. WHEN 玩家的体力值为 0, THE Stamina_System SHALL 禁止玩家进入任何关卡，并显示"体力已用完"的提示
4. THE Stamina_System SHALL 在关卡选择页面显示玩家当前剩余体力值
5. WHEN 玩家重新进入游戏, THE Stamina_System SHALL 重新初始化体力值为 5 点

### 需求 7：难度递进系统

**用户故事：** 作为玩家，我希望前面的关卡简单、后面的关卡逐步变难，以获得循序渐进的挑战体验。

#### 验收标准

1. THE Difficulty_System SHALL 支持三个难度等级：简单、中等、困难，具体参数由 Level_Config 配置文件定义
2. THE Difficulty_System SHALL 从 Level_Config 中读取简单等级的网格尺寸、分块类型和交互模式配置
3. THE Difficulty_System SHALL 从 Level_Config 中读取中等等级的网格尺寸、分块类型和交互模式配置
4. THE Difficulty_System SHALL 从 Level_Config 中读取困难等级的网格尺寸、分块类型和交互模式配置
5. THE Difficulty_System SHALL 从 Level_Config 配置文件中读取每个关卡的难度等级
6. THE Difficulty_System SHALL 从 Level_Config 中读取每个难度等级的倒计时时长配置
7. WHEN Level_Manager 请求某关卡的配置, THE Difficulty_System SHALL 从 Level_Config 中查找该关卡序号对应的完整配置并返回
8. THE Difficulty_System SHALL 在关卡选择页面为每个关卡显示 Level_Config 中定义的难度等级标签

### 需求 8：通关结果评分机制

**用户故事：** 作为玩家，我希望通关后能获得星级评分，以激励我重玩关卡追求更高成绩。

#### 验收标准

1. WHEN 玩家通关一个关卡, THE Star_Rating SHALL 根据剩余时间和已移动步数计算 1 星至 3 星的评分
2. THE Star_Rating SHALL 为每个难度等级定义独立的评分阈值：剩余时间占比和步数上限
3. WHEN 剩余时间占总时长的比例大于等于 60% 且步数低于该难度的优秀步数阈值, THE Star_Rating SHALL 评定为 3 星
4. WHEN 剩余时间占总时长的比例大于等于 30% 且步数低于该难度的良好步数阈值, THE Star_Rating SHALL 评定为 2 星
5. WHEN 玩家通关但不满足 2 星条件, THE Star_Rating SHALL 评定为 1 星
6. THE Star_Rating SHALL 在通关结果页面以星星图标形式展示评分结果，同时显示剩余时间和步数详情
7. THE Star_Rating SHALL 在关卡选择页面为已通关的关卡显示该会话内获得的最高星级评分

### 需求 9：微信分享功能

**用户故事：** 作为玩家，我希望通关后能将成绩分享给微信好友或朋友圈，以展示我的游戏成就并邀请好友一起玩。

#### 验收标准

1. WHEN 玩家在通关结果页面点击"分享给好友"按钮, THE Share_Controller SHALL 调用微信原生 wx.shareAppMessage API 将通关成绩分享给微信好友
2. WHEN 玩家在通关结果页面点击"分享到朋友圈"按钮, THE Share_Controller SHALL 调用微信原生 wx.onShareTimeline API 将通关成绩分享到朋友圈
3. THE Share_Controller SHALL 在分享卡片中包含关卡编号、星级评分和剩余时间信息
4. THE Share_Controller SHALL 为分享卡片生成包含拼图原图缩略图的封面图片
5. WHEN 其他用户点击分享卡片, THE Share_Controller SHALL 引导该用户打开拼图游戏小程序的首页
6. IF 微信分享 API 调用失败, THEN THE Share_Controller SHALL 显示"分享失败，请重试"的提示信息

### 需求 10：关卡总数定义

**用户故事：** 作为游戏运营者，我希望明确定义关卡总数，以确保游戏内容量可控且难度分布合理。

#### 验收标准

1. THE Level_Manager SHALL 从 Level_Config 配置文件中读取关卡总数（代码不硬编码具体数值，默认示例配置为 10 关）
2. THE Difficulty_System SHALL 从 Level_Config 中读取每个关卡的难度等级，不硬编码难度分配规则
3. THE Level_Manager SHALL 在关卡选择页面展示 Level_Config 中定义的全部关卡
4. WHEN 玩家通过 Level_Config 中定义的最后一关, THE Level_Manager SHALL 显示"恭喜通关全部关卡"的祝贺页面

### 需求 12：关卡配置化管理

**用户故事：** 作为游戏运营者，我希望通过配置文件管理所有关卡信息（包括图片、难度、参数），以便在不修改代码的情况下调整关卡内容和难度参数。

#### 验收标准

1. THE Level_Config SHALL 以 JSON 配置文件（miniprogram/config/levels.json）的形式定义所有关卡数据
2. THE Level_Config SHALL 为每个关卡定义以下字段：关卡序号（level）、图片路径（image）、图片比例（imageRatio）、难度等级（difficulty）、难度标签（difficultyLabel）、网格尺寸（gridSize）、分块类型（pieceType）、倒计时时长（timeLimit）、评分阈值（starThresholds）
3. THE Level_Config SHALL 将图片素材统一存放在 miniprogram/images/puzzles/ 目录下，配置文件中使用相对路径引用
4. WHEN Level_Manager 初始化关卡数据, THE Level_Manager SHALL 从 Level_Config 配置文件中加载并解析关卡数据，而非使用硬编码逻辑
5. WHEN Difficulty_System 获取难度配置, THE Difficulty_System SHALL 从 Level_Config 配置文件中读取对应关卡的配置，而非使用硬编码的 switch/case 逻辑
6. WHEN 运营需要调整难度参数、更换图片或增减关卡, THE Level_Config SHALL 仅需修改 JSON 配置文件即可生效，无需修改代码
7. WHEN Level_Config 配置文件加载失败, THE Level_Manager SHALL 显示错误提示并阻止进入游戏

### 需求 11：重玩已通关卡

**用户故事：** 作为玩家，我希望在同一次游戏会话内能够重玩已通过的关卡，以追求更高的星级评分。

#### 验收标准

1. WHEN 玩家在关卡选择页面选择一个已通关的关卡, THE Replay_System SHALL 允许玩家重新进入该关卡
2. WHEN 玩家重玩已通关的关卡, THE Stamina_System SHALL 不扣除体力值
3. WHEN 玩家重玩已通关的关卡, THE Level_Manager SHALL 重新随机打乱 Puzzle_Piece 排列，生成新的拼图布局
4. WHEN 玩家重玩通关后获得的星级评分高于之前的记录, THE Star_Rating SHALL 更新该关卡在关卡选择页面显示的最高星级评分
5. WHEN 玩家重玩通关后获得的星级评分低于或等于之前的记录, THE Star_Rating SHALL 保留之前的最高星级评分不变
6. THE Replay_System SHALL 在关卡选择页面为已通关的关卡显示"重玩"标识，与未通关的关卡区分
