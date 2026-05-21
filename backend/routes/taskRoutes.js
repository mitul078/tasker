const express = require('express');
const router  = express.Router();
const {
  getToday,
  getHistory,
  getHeatmap,
  getStats,
  createTask,
  updateTask,
  deleteTask,
} = require('../controllers/taskController');

// ── Read ─────────────────────────────────────────────────────
router.get('/today',   getToday);
router.get('/history', getHistory);
router.get('/heatmap', getHeatmap);
router.get('/stats',   getStats);

// ── Write ─────────────────────────────────────────────────────
router.post('/',       createTask);
router.patch('/:id',   updateTask);
router.delete('/:id',  deleteTask);

module.exports = router;
