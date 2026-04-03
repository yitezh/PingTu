// 云函数：上传关卡配置到云数据库
// 部署后在云开发控制台手动调用一次即可
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const db = cloud.database();

const levels = [
  {
    level: 1,
    image: 'cloud://cloud1-6gg9r2gba4207d61.636c-cloud1-6gg9r2gba4207d61-1418981614/puzzles/level1.jpg',
    difficulty: 'easy',
    difficultyLabel: '简单',
    gridSize: 3,
    pieceType: 'regular',
    timeLimit: 120,
    starThresholds: { excellentSteps: 12, goodSteps: 20 }
  },
  {
    level: 2,
    image: 'cloud://cloud1-6gg9r2gba4207d61.636c-cloud1-6gg9r2gba4207d61-1418981614/puzzles/level2.jpg',
    difficulty: 'medium',
    difficultyLabel: '中等',
    gridSize: 4,
    pieceType: 'regular',
    timeLimit: 180,
    starThresholds: { excellentSteps: 25, goodSteps: 40 }
  },
  {
    level: 3,
    image: 'cloud://cloud1-6gg9r2gba4207d61.636c-cloud1-6gg9r2gba4207d61-1418981614/puzzles/level3.jpg',
    difficulty: 'hard',
    difficultyLabel: '困难',
    gridSize: 5,
    pieceType: 'regular',
    timeLimit: 300,
    starThresholds: { excellentSteps: 40, goodSteps: 65 }
  }
];

exports.main = async (event, context) => {
  // 先清空旧数据
  const oldData = await db.collection('levels').get();
  for (const item of oldData.data) {
    await db.collection('levels').doc(item._id).remove();
  }

  // 插入新数据
  const results = [];
  for (const level of levels) {
    const res = await db.collection('levels').add({ data: level });
    results.push(res);
  }

  return { message: '上传成功', count: results.length };
};
