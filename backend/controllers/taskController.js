const Task        = require('../models/Task');
const { getTodayString }      = require('../utils/dateUtils');
const { groupByDate, computeStats } = require('../utils/statsUtils');

/* ── GET /api/tasks/today ─────────────────────────────────── */
const getToday = async (req, res, next) => {
  try {
    const today = getTodayString();
    const tasks = await Task.find({ date: today }).sort({ createdAt: 1 });
    res.json(tasks);
  } catch (err) { next(err); }
};

/* ── GET /api/tasks/history ───────────────────────────────── */
const getHistory = async (req, res, next) => {
  try {
    const tasks = await Task.find().sort({ date: -1, createdAt: 1 });
    const grouped = groupByDate(tasks);

    // Return as sorted array (newest first), strip the tasks array for brevity
    const result = Object.values(grouped)
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(({ tasks: t, ...rest }) => ({ ...rest, tasks: t }));

    res.json(result);
  } catch (err) { next(err); }
};

/* ── GET /api/tasks/heatmap ───────────────────────────────── */
// Returns a lightweight map { "YYYY-MM-DD": { total, completed } }
// covering the past 365 days — optimised for the contribution heatmap.
const getHeatmap = async (req, res, next) => {
  try {
    const today = getTodayString();
    const yearAgo = new Date();
    yearAgo.setFullYear(yearAgo.getFullYear() - 1);
    const yearAgoStr = yearAgo.toLocaleDateString('en-CA');

    const tasks = await Task.find(
      { date: { $gte: yearAgoStr, $lte: today } },
      { date: 1, completed: 1, _id: 0 }
    );

    const map = {};
    for (const { date, completed } of tasks) {
      if (!map[date]) map[date] = { total: 0, completed: 0 };
      map[date].total++;
      if (completed) map[date].completed++;
    }

    res.json(map);
  } catch (err) { next(err); }
};

/* ── GET /api/tasks/stats ─────────────────────────────────── */
const getStats = async (req, res, next) => {
  try {
    const tasks   = await Task.find();
    const grouped = groupByDate(tasks);
    const stats   = computeStats(grouped);
    res.json(stats);
  } catch (err) { next(err); }
};

/* ── POST /api/tasks ──────────────────────────────────────── */
const createTask = async (req, res, next) => {
  try {
    const { title, description, priority } = req.body;
    const task = await Task.create({
      title,
      description: description || '',
      priority:    priority    || 'medium',
      date:        getTodayString(),
    });
    res.status(201).json(task);
  } catch (err) { next(err); }
};

/* ── PATCH /api/tasks/:id ─────────────────────────────────── */
const updateTask = async (req, res, next) => {
  try {
    const update = { ...req.body };

    if (req.body.completed === true)  update.completedAt = new Date();
    if (req.body.completed === false) update.completedAt = null;

    const task = await Task.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  } catch (err) { next(err); }
};

/* ── DELETE /api/tasks/:id ────────────────────────────────── */
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Deleted', id: req.params.id });
  } catch (err) { next(err); }
};

module.exports = { getToday, getHistory, getHeatmap, getStats, createTask, updateTask, deleteTask };
