module.exports = {
  "totalLevels": 3,
  "levels": [
    {
      "level": 1,
      "image": "images/puzzles/level1.jpg",
      "difficulty": "easy",
      "difficultyLabel": "简单",
      "gridSize": 3,
      "pieceType": "regular",
      "timeLimit": 120,
      "starThresholds": { "excellentSteps": 12, "goodSteps": 20 }
    },
    {
      "level": 2,
      "image": "images/puzzles/level2.jpg",
      "difficulty": "medium",
      "difficultyLabel": "中等",
      "gridSize": 4,
      "pieceType": "regular",
      "timeLimit": 180,
      "starThresholds": { "excellentSteps": 25, "goodSteps": 40 }
    },
    {
      "level": 3,
      "image": "images/puzzles/level3.jpg",
      "difficulty": "hard",
      "difficultyLabel": "困难",
      "gridSize": 5,
      "pieceType": "regular",
      "timeLimit": 300,
      "starThresholds": { "excellentSteps": 40, "goodSteps": 65 }
    }
  ]
};
