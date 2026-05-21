const { getTodayString } = require('./dateUtils');

/**
 * Group a flat array of tasks into a map keyed by date.
 * Each value: { date, tasks, total, completed }
 */
const groupByDate = (tasks) => {
  const map = {};
  for (const task of tasks) {
    if (!map[task.date]) {
      map[task.date] = { date: task.date, tasks: [], total: 0, completed: 0 };
    }
    map[task.date].tasks.push(task);
    map[task.date].total++;
    if (task.completed) map[task.date].completed++;
  }
  return map;
};

/**
 * Compute aggregate stats from a map of grouped days.
 * Returns: { totalDays, totalTasks, avgCompletion, streak }
 */
const computeStats = (grouped) => {
  const today = getTodayString();
  const dates = Object.keys(grouped).sort();

  const totalDays  = dates.length;
  const totalTasks = dates.reduce((s, d) => s + grouped[d].total, 0);
  const avgCompletion =
    totalDays === 0
      ? 0
      : Math.round(
          (dates.reduce(
            (s, d) => s + grouped[d].completed / grouped[d].total,
            0
          ) / totalDays) * 100
        );

  // Streak: consecutive past days (≤ today) with 100% completion, backwards from today
  let streak = 0;
  const sortedDesc = dates.filter(d => d <= today).sort((a, b) => b.localeCompare(a));
  for (const d of sortedDesc) {
    const { total, completed } = grouped[d];
    if (total > 0 && completed === total) {
      streak++;
    } else {
      break;
    }
  }

  return { totalDays, totalTasks, avgCompletion, streak };
};

module.exports = { groupByDate, computeStats };
