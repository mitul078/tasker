import { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { getHistory, getHeatmap, getStats } from '../lib/api';
import ContributionHeatmap from '../components/ContributionHeatmap';

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date      = new Date(y, m - 1, d);
  const today     = new Date();
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);

  const same = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth()    === b.getMonth()    &&
    a.getDate()     === b.getDate();

  if (same(date, today))     return { label: 'TODAY',     sub: date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) };
  if (same(date, yesterday)) return { label: 'YESTERDAY', sub: date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) };
  return {
    label: date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
    sub:   date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
  };
}

function getGrade(pct, total) {
  if (total === 0) return { char: '—', color: 'var(--text-muted)',    bg: 'var(--bg-card)',              border: 'var(--border)',          label: 'No tasks' };
  if (pct === 100) return { char: 'S', color: 'var(--success)',       bg: 'var(--success-light)',        border: 'var(--success-mid)',     label: 'Perfect' };
  if (pct >= 80)   return { char: 'A', color: 'var(--accent-text)',   bg: 'var(--accent-light)',         border: 'var(--accent)',          label: 'Strong' };
  if (pct >= 60)   return { char: 'B', color: '#FBBF24',              bg: '#1C1500',                     border: '#713F12',               label: 'Good' };
  if (pct >= 40)   return { char: 'C', color: 'var(--text-secondary)',bg: 'var(--bg-card)',              border: 'var(--border-mid)',      label: 'Fair' };
  return                   { char: 'D', color: 'var(--danger)',        bg: 'var(--danger-light)',         border: '#7F1D1D',               label: 'Incomplete' };
}

const PRIO_COLOR = { high: 'var(--priority-high)', medium: 'var(--priority-medium)', low: 'var(--priority-low)' };

export default function History() {
  const [history,  setHistory]  = useState([]);
  const [heatmap,  setHeatmap]  = useState({});
  const [stats,    setStats]    = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    (async () => {
      try {
        const [h, hm, s] = await Promise.all([getHistory(), getHeatmap(), getStats()]);
        setHistory(h);
        setHeatmap(hm);
        setStats(s);
        // Auto-expand today + yesterday
        const init = {};
        h.slice(0, 2).forEach(day => { init[day.date] = true; });
        setExpanded(init);
      } catch (e) {
        console.error('Failed to load history:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggle = (date) => setExpanded(p => ({ ...p, [date]: !p[date] }));

  return (
    <>
      <Head>
        <title>Daily — Mission Log</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="app">
        {/* ── Nav ───────────────────────────────────────────── */}
        <header className="nav">
          <div className="nav-inner">
            <Link href="/" className="nav-back">
              <span className="back-arr">←</span> Today
            </Link>
            <div className="nav-brand"><span className="dot">◆</span>MISSION LOG</div>
            <div style={{ width: 72 }} />
          </div>
        </header>

        <main className="main">
          {/* ── Page header ─────────────────────────────────── */}
          <section className="page-head">
            <div>
              <p className="eyebrow">RECORDS</p>
              <h1 className="page-title">Mission Log</h1>
            </div>
            {stats && (
              <p className="page-sub">
                Every completed task is a deposit<br />into who you're becoming.
              </p>
            )}
          </section>

          {/* ── Stats row ───────────────────────────────────── */}
          {!loading && stats && (
            <div className="stats-grid">
              {[
                { val: stats.totalDays,    lbl: 'DAYS TRACKED'   },
                { val: stats.totalTasks,   lbl: 'TOTAL TASKS'    },
                { val: `${stats.avgCompletion}%`, lbl: 'AVG COMPLETION' },
                {
                  val: (
                    <span style={{ color: stats.streak >= 3 ? 'var(--success)' : 'inherit' }}>
                      {stats.streak}{stats.streak >= 3 ? ' 🔥' : ''}
                    </span>
                  ),
                  lbl: 'DAY STREAK'
                },
              ].map(({ val, lbl }, i) => (
                <div key={i} className="stat-box">
                  <span className="stat-val">{val}</span>
                  <span className="stat-lbl">{lbl}</span>
                </div>
              ))}
            </div>
          )}

          <div className="rule" />

          {/* ── Contribution Heatmap ───────────────────────── */}
          <section className="heatmap-section">
            <div className="section-label">
              <span className="sec-eye">CONTRIBUTION GRAPH</span>
              <span className="sec-sub">1 year of daily task activity</span>
            </div>
            {loading ? (
              <div className="hm-skel" />
            ) : (
              <ContributionHeatmap heatmap={heatmap} />
            )}
          </section>

          <div className="rule" />

          {/* ── Day-by-day log ──────────────────────────────── */}
          <section className="log-section">
            <div className="section-label">
              <span className="sec-eye">DAILY BREAKDOWN</span>
              <span className="sec-sub">{history.length} days recorded</span>
            </div>

            {loading ? (
              <div className="skels">
                {[96, 72, 80, 68].map((h, i) => (
                  <div key={i} className="skel" style={{ height: h, animationDelay: `${i * 60}ms` }} />
                ))}
              </div>
            ) : history.length === 0 ? (
              <div className="empty">
                <p className="empty-h">No history yet.</p>
                <p className="empty-s">Complete tasks each day and they'll appear here.</p>
                <Link href="/" className="empty-cta">Start Today →</Link>
              </div>
            ) : (
              <div className="log-list">
                {history.map((day, i) => {
                  const pct   = day.total ? Math.round((day.completed / day.total) * 100) : 0;
                  const grade = getGrade(pct, day.total);
                  const date  = formatDate(day.date);
                  const open  = expanded[day.date];

                  return (
                    <div key={day.date} className="log-entry" style={{ animationDelay: `${i * 28}ms` }}>
                      {/* ── Row header ── */}
                      <button className="log-row" onClick={() => toggle(day.date)}>
                        {/* Date */}
                        <div className="log-date">
                          <span className="log-wkd">{date.label}</span>
                          <span className="log-full">{date.sub}</span>
                        </div>

                        {/* Bar + count */}
                        <div className="log-mid">
                          <div className="log-bar-track">
                            <div
                              className="log-bar-fill"
                              style={{
                                width: `${pct}%`,
                                background: pct === 100 ? 'var(--success)' :
                                            pct === 0   ? 'var(--border-mid)' : 'var(--accent)',
                              }}
                            />
                          </div>
                          <span className="log-pct">
                            {day.completed}/{day.total} · {pct}%
                          </span>
                        </div>

                        {/* Grade + chevron */}
                        <div className="log-right">
                          <span
                            className="grade"
                            style={{ color: grade.color, background: grade.bg, borderColor: grade.border }}
                          >
                            {grade.char}
                          </span>
                          <span className={`chevron ${open ? 'ch-open' : ''}`}>▾</span>
                        </div>
                      </button>

                      {/* ── Expanded tasks ── */}
                      {open && (
                        <div className="log-tasks">
                          {day.tasks.map((task) => (
                            <div key={task._id} className={`lt ${task.completed ? 'lt-done' : 'lt-miss'}`}>
                              <span
                                className="lt-chk"
                                style={{
                                  background:   task.completed ? 'var(--success)'  : 'transparent',
                                  borderColor:  task.completed ? 'var(--success)'  : 'var(--border-strong)',
                                }}
                              >
                                {task.completed && (
                                  <svg width="8" height="7" viewBox="0 0 8 7" fill="none">
                                    <path d="M1 3.5L3 6L7 1" stroke="white" strokeWidth="1.4"
                                      strokeLinecap="round" strokeLinejoin="round" />
                                  </svg>
                                )}
                              </span>

                              <span className={`lt-title ${task.completed ? 'lt-title-done' : ''}`}>
                                {task.title}
                              </span>

                              <span className="lt-prio" style={{ color: PRIO_COLOR[task.priority] }}>
                                {task.priority.slice(0, 3).toUpperCase()}
                              </span>

                              {task.completed && task.completedAt ? (
                                <span className="lt-time">
                                  {new Date(task.completedAt).toLocaleTimeString('en-US', {
                                    hour: '2-digit', minute: '2-digit',
                                  })}
                                </span>
                              ) : (
                                <span className="lt-missed">MISSED</span>
                              )}
                            </div>
                          ))}

                          {/* Day footer */}
                          <div className="log-footer">
                            <span style={{ color: grade.color, fontWeight: 600 }}>{grade.label}</span>
                            {' · '}
                            {pct === 100
                              ? 'All tasks completed.'
                              : `${day.total - day.completed} task${day.total - day.completed !== 1 ? 's' : ''} left incomplete.`}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      <style jsx>{`
        .app { min-height: 100vh; }

        /* ── Nav ──────────────────────────────────────────── */
        .nav {
          position: sticky; top: 0; z-index: 100;
          background: rgba(15,15,14,0.90); backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--border);
        }
        .nav-inner {
          max-width: var(--max-w); margin: 0 auto;
          padding: 0 32px; height: 52px;
          display: flex; align-items: center; justify-content: space-between;
        }
        .nav-back {
          font-size: 12px; font-weight: 500; color: var(--text-secondary);
          display: flex; align-items: center; gap: 6px;
          transition: color .15s; width: 72px;
        }
        .nav-back:hover { color: var(--text-primary); }
        .back-arr { transition: transform .15s; }
        .nav-back:hover .back-arr { transform: translateX(-3px); }
        .nav-brand {
          font-size: 11px; font-weight: 700; letter-spacing: .18em;
          color: var(--text-primary); display: flex; align-items: center; gap: 7px;
        }
        .dot { font-size: 7px; color: var(--accent); }

        /* ── Main ─────────────────────────────────────────── */
        .main { max-width: var(--max-w); margin: 0 auto; padding: 0 32px 80px; }

        /* ── Page header ──────────────────────────────────── */
        .page-head {
          padding: 48px 0 32px;
          display: flex; justify-content: space-between; align-items: flex-end; gap: 24px;
          animation: fadeUp .45s var(--ease) both;
        }
        .eyebrow { font-size: 10px; font-weight: 600; letter-spacing: .16em; color: var(--accent); margin-bottom: 6px; }
        .page-title {
          font-size: clamp(36px, 6vw, 58px); font-weight: 300;
          color: var(--text-primary); letter-spacing: -.03em; line-height: 1;
        }
        .page-sub {
          font-size: 13px; font-weight: 400; color: var(--text-secondary);
          text-align: right; line-height: 1.6; max-width: 240px;
        }

        /* ── Stats grid ───────────────────────────────────── */
        .stats-grid {
          display: grid; grid-template-columns: repeat(4, 1fr);
          gap: 1px; background: var(--border);
          border: 1px solid var(--border); margin-bottom: 0;
          animation: fadeUp .45s .08s var(--ease) both;
        }
        .stat-box {
          background: var(--bg-elevated); padding: 20px 18px;
          display: flex; flex-direction: column; gap: 4px;
        }
        .stat-val {
          font-size: 28px; font-weight: 300; color: var(--text-primary);
          letter-spacing: -.02em; line-height: 1;
        }
        .stat-lbl {
          font-size: 9px; font-weight: 600; letter-spacing: .14em;
          color: var(--text-muted); text-transform: uppercase;
        }

        /* ── Rule ─────────────────────────────────────────── */
        .rule { height: 1px; background: var(--border); }

        /* ── Section label ────────────────────────────────── */
        .heatmap-section { padding: 28px 0; animation: fadeUp .45s .12s var(--ease) both; }
        .log-section     { padding: 24px 0 0; animation: fadeUp .45s .16s var(--ease) both; }
        .section-label {
          display: flex; align-items: baseline; gap: 12px; margin-bottom: 18px;
        }
        .sec-eye { font-size: 10px; font-weight: 600; letter-spacing: .14em; color: var(--text-muted); }
        .sec-sub { font-size: 12px; color: var(--text-faint); font-weight: 400; }

        .hm-skel {
          height: 120px;
          background: linear-gradient(90deg, var(--bg-card) 25%, var(--bg-hover) 50%, var(--bg-card) 75%);
          background-size: 200% 100%; animation: shimmer 1.6s infinite;
        }

        /* ── Skeletons ────────────────────────────────────── */
        .skels { display: flex; flex-direction: column; gap: 1px; }
        .skel {
          background: linear-gradient(90deg, var(--bg-card) 25%, var(--bg-hover) 50%, var(--bg-card) 75%);
          background-size: 200% 100%; animation: shimmer 1.6s infinite;
        }

        /* ── Empty ────────────────────────────────────────── */
        .empty { padding: 64px 0; text-align: center; }
        .empty-h { font-size: 22px; font-weight: 300; color: var(--text-secondary); margin-bottom: 10px; }
        .empty-s { font-size: 13px; color: var(--text-muted); margin-bottom: 24px; }
        .empty-cta {
          display: inline-block; padding: 10px 20px;
          background: var(--accent); color: #fff;
          font-size: 12px; font-weight: 600; letter-spacing: .08em;
          transition: background .15s;
        }
        .empty-cta:hover { background: var(--accent-hover); }

        /* ── Log list ─────────────────────────────────────── */
        .log-list { display: flex; flex-direction: column; }
        .log-entry {
          border-bottom: 1px solid var(--border);
          animation: fadeUp .3s var(--ease) both;
        }
        .log-entry:first-child { border-top: 1px solid var(--border); margin-top: -1px; }

        /* Row header button */
        .log-row {
          width: 100%; display: flex; align-items: center; gap: 20px;
          padding: 17px 24px; background: transparent; text-align: left;
          transition: background .12s; cursor: pointer;
        }
        .log-row:hover { background: var(--bg-hover); }

        .log-date { flex-shrink: 0; width: 130px; }
        .log-wkd {
          display: block; font-size: 9px; font-weight: 700;
          letter-spacing: .14em; color: var(--text-muted); margin-bottom: 2px;
        }
        .log-full { font-size: 12px; font-weight: 500; color: var(--text-primary); white-space: nowrap; }

        .log-mid { flex: 1; display: flex; flex-direction: column; gap: 5px; }
        .log-bar-track { height: 2px; background: var(--border-mid); }
        .log-bar-fill { height: 2px; transition: width .7s var(--ease); }
        .log-pct { font-size: 11px; color: var(--text-secondary); letter-spacing: .02em; }

        .log-right { flex-shrink: 0; display: flex; align-items: center; gap: 12px; }
        .grade {
          font-size: 15px; font-weight: 600;
          width: 32px; height: 32px; border: 1px solid;
          display: flex; align-items: center; justify-content: center;
          letter-spacing: 0;
        }
        .chevron { font-size: 13px; color: var(--text-muted); transition: transform .2s var(--ease); }
        .ch-open { transform: rotate(180deg); }

        /* Expanded tasks */
        .log-tasks {
          background: var(--bg-card); border-top: 1px solid var(--border);
          padding: 0 24px 0 174px;
          animation: slideDown .2s var(--ease) both;
        }
        .lt {
          display: flex; align-items: center; gap: 10px;
          padding: 10px 0; border-bottom: 1px solid var(--border);
        }
        .lt:last-of-type { border-bottom: none; }
        .lt-done { opacity: .6; }

        .lt-chk {
          flex-shrink: 0; width: 16px; height: 16px;
          border: 1.5px solid; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
        }
        .lt-title { flex: 1; font-size: 13px; color: var(--text-primary); font-weight: 400; }
        .lt-title-done {
          text-decoration: line-through;
          text-decoration-color: var(--text-muted);
          color: var(--text-muted);
        }
        .lt-prio { font-size: 9px; font-weight: 700; letter-spacing: .1em; }
        .lt-time { font-size: 10px; color: var(--success); letter-spacing: .04em; font-weight: 500; white-space: nowrap; }
        .lt-missed {
          font-size: 9px; font-weight: 700; letter-spacing: .1em;
          color: var(--danger); background: var(--danger-light);
          padding: 2px 6px; border: 1px solid #7F1D1D;
        }
        .log-footer {
          padding: 11px 0; font-size: 11px; color: var(--text-secondary); letter-spacing: .02em;
        }

        /* ── Responsive ───────────────────────────────────── */
        @media (max-width: 700px) {
          .main { padding: 0 18px 60px; }
          .nav-inner { padding: 0 18px; }
          .page-head { flex-direction: column; align-items: flex-start; padding: 32px 0 20px; }
          .page-sub { text-align: left; }
          .stats-grid { grid-template-columns: repeat(2, 1fr); }
          .log-tasks { padding: 0 18px; }
          .log-date { width: 90px; }
          .log-row { padding: 14px 18px; gap: 12px; }
        }
      `}</style>
    </>
  );
}
