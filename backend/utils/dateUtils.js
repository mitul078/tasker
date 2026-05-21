/**
 * Returns today's date as YYYY-MM-DD in the server's local timezone.
 * Using en-CA locale gives us the ISO-style YYYY-MM-DD format natively.
 */
const getTodayString = () =>
  new Date().toLocaleDateString('en-CA');

/**
 * Given a YYYY-MM-DD string, returns a JS Date object (midnight local time).
 */
const parseLocalDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/**
 * Returns true if dateStr (YYYY-MM-DD) is today.
 */
const isToday = (dateStr) =>
  dateStr === getTodayString();

module.exports = { getTodayString, parseLocalDate, isToday };
