import { useMemo, useState, useEffect } from 'react';

const WEEKS      = 52;
const CELL_SIZE  = 12;
const CELL_GAP   = 3;
const STRIDE     = CELL_SIZE + CELL_GAP;
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];
const MONTHS     = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/* ── Color logic ─────────────────────────────────────────── */
function getCellColor(data, isFuture) {
  if (isFuture || !data || data.total === 0) return 'var(--heat-empty)';
  const { total, completed } = data;
  if (completed === total) {
    if (total >= 7) return 'var(--heat-green-4)';
    if (total >= 5) return 'var(--heat-green-3)';
    if (total >= 3) return 'var(--heat-green-2)';
    return 'var(--heat-green-1)';
  }
  // Any task incomplete → red
  const incomplete = total - completed;
  if (incomplete >= 4) return 'var(--heat-red-4)';
  if (incomplete >= 3) return 'var(--heat-red-3)';
  if (incomplete >= 2) return 'var(--heat-red-2)';
  return 'var(--heat-red-1)';
}

function getCellTitle(cell) {
  if (cell.isFuture) return '';
  if (!cell.data || cell.data.total === 0) return `No tasks — ${cell.date}`;
  const { total, completed } = cell.data;
  if (completed === total) return `✓ ${completed}/${total} complete — ${cell.date}`;
  return `${completed}/${total} done, ${total - completed} missed — ${cell.date}`;
}

/* ── Build 52-week grid ──────────────────────────────────── */
function buildGrid(heatmap) {
  const today     = new Date();
  const todayStr  = today.toLocaleDateString('en-CA');

  // Start from the Sunday ~52 weeks ago
  const start = new Date(today);
  start.setDate(today.getDate() - WEEKS * 7);
  const dow = start.getDay(); // 0=Sun
  start.setDate(start.getDate() - dow);

  const weeks       = [];
  const monthLabels = [];
  let lastMonth     = -1;

  for (let w = 0; w < WEEKS; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      const dateStr  = date.toLocaleDateString('en-CA');
      const isFuture = date > today;
      const isToday  = dateStr === todayStr;

      if (d === 0 && !isFuture && date.getMonth() !== lastMonth) {
        monthLabels.push({ weekIndex: w, label: MONTHS[date.getMonth()] });
        lastMonth = date.getMonth();
      }

      week.push({ date: dateStr, data: heatmap[dateStr] || null, isFuture, isToday });
    }
    weeks.push(week);
  }
  return { weeks, monthLabels };
}

/* ── Component ───────────────────────────────────────────── */
export default function ContributionHeatmap({ heatmap }) {
  const [tooltip, setTooltip] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const { weeks, monthLabels } = useMemo(
    () => buildGrid(heatmap || {}),
    [heatmap]
  );

  if (!mounted) return null;

  return (
    <div className="hm-root">
      <div className="hm-wrap">
        {/* ── Day labels ── */}
        <div className="hm-days">
          {DAY_LABELS.map((label, i) => (
            <div key={i} className="hm-day-lbl">{label}</div>
          ))}
        </div>

        {/* ── Grid body ── */}
        <div className="hm-body">
          {/* Month labels */}
          <div className="hm-months" style={{ width: WEEKS * STRIDE }}>
            {monthLabels.map(({ weekIndex, label }) => (
              <span
                key={label + weekIndex}
                className="hm-month-lbl"
                style={{ left: weekIndex * STRIDE }}
              >
                {label}
              </span>
            ))}
          </div>

          {/* Cells */}
          <div className="hm-grid">
            {weeks.map((week, w) => (
              <div key={w} className="hm-week">
                {week.map((cell, d) => {
                  const color = getCellColor(cell.data, cell.isFuture);
                  return (
                    <div
                      key={d}
                      className={`hm-cell${cell.isToday ? ' hm-today' : ''}`}
                      style={{ background: color }}
                      title={getCellTitle(cell)}
                      onMouseEnter={(e) => {
                        const title = getCellTitle(cell);
                        if (title) setTooltip({ text: title, color, x: e.clientX, y: e.clientY });
                      }}
                      onMouseMove={(e) => {
                        if (tooltip) setTooltip(t => ({ ...t, x: e.clientX, y: e.clientY }));
                      }}
                      onMouseLeave={() => setTooltip(null)}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Legend ── */}
      <div className="hm-legend">
        <span className="hm-leg-lbl">Less</span>
        {['var(--heat-empty)','var(--heat-green-1)','var(--heat-green-2)','var(--heat-green-3)','var(--heat-green-4)'].map((c, i) => (
          <div key={i} className="hm-leg-cell" style={{ background: c }} />
        ))}
        <span className="hm-leg-lbl">More</span>
        <span className="hm-leg-sep">·</span>
        {['var(--heat-red-1)','var(--heat-red-2)','var(--heat-red-3)','var(--heat-red-4)'].map((c, i) => (
          <div key={i} className="hm-leg-cell" style={{ background: c }} />
        ))}
        <span className="hm-leg-lbl" style={{ color: 'var(--heat-red-3)' }}>Incomplete</span>
      </div>

      {/* ── Floating tooltip ── */}
      {tooltip && (
        <div
          className="hm-tooltip"
          style={{ top: tooltip.y - 36, left: tooltip.x + 14 }}
        >
          <span className="hm-tip-dot" style={{ background: tooltip.color }} />
          {tooltip.text}
        </div>
      )}

      <style jsx>{`
        .hm-root {
          position: relative;
          overflow-x: auto;
          padding-bottom: 4px;
        }
        .hm-wrap {
          display: flex;
          gap: 6px;
          align-items: flex-start;
          min-width: max-content;
        }
        /* Day labels column */
        .hm-days {
          display: flex;
          flex-direction: column;
          padding-top: 22px;
          gap: ${CELL_GAP}px;
        }
        .hm-day-lbl {
          height: ${CELL_SIZE}px;
          font-size: 10px;
          font-weight: 500;
          color: var(--text-muted);
          letter-spacing: 0.04em;
          line-height: ${CELL_SIZE}px;
          text-align: right;
          min-width: 28px;
        }
        /* Body */
        .hm-body { display: flex; flex-direction: column; gap: 6px; }
        /* Month row */
        .hm-months {
          position: relative;
          height: 16px;
          flex-shrink: 0;
        }
        .hm-month-lbl {
          position: absolute;
          font-size: 11px;
          font-weight: 500;
          color: var(--text-secondary);
          letter-spacing: 0.04em;
          white-space: nowrap;
        }
        /* Grid */
        .hm-grid {
          display: flex;
          gap: ${CELL_GAP}px;
        }
        .hm-week {
          display: flex;
          flex-direction: column;
          gap: ${CELL_GAP}px;
        }
        .hm-cell {
          width:  ${CELL_SIZE}px;
          height: ${CELL_SIZE}px;
          border-radius: 2px;
          cursor: default;
          transition: opacity 0.1s, outline 0.1s;
          border: 1px solid rgba(255,255,255,0.04);
        }
        .hm-cell:hover { opacity: 0.85; outline: 1px solid var(--border-strong); }
        .hm-today {
          outline: 1.5px solid var(--accent) !important;
          outline-offset: 1px;
        }
        /* Legend */
        .hm-legend {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 10px;
          justify-content: flex-end;
        }
        .hm-leg-lbl {
          font-size: 11px;
          color: var(--text-muted);
          letter-spacing: 0.04em;
        }
        .hm-leg-cell {
          width: 12px;
          height: 12px;
          border-radius: 2px;
          border: 1px solid rgba(255,255,255,0.04);
        }
        .hm-leg-sep {
          font-size: 13px;
          color: var(--border-strong);
          margin: 0 4px;
        }
        /* Tooltip */
        .hm-tooltip {
          position: fixed;
          background: var(--bg-active);
          border: 1px solid var(--border-mid);
          padding: 5px 10px;
          font-size: 11px;
          font-weight: 500;
          color: var(--text-primary);
          letter-spacing: 0.03em;
          white-space: nowrap;
          pointer-events: none;
          z-index: 9999;
          display: flex;
          align-items: center;
          gap: 7px;
          border-radius: 3px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.5);
        }
        .hm-tip-dot {
          width: 8px;
          height: 8px;
          border-radius: 2px;
          flex-shrink: 0;
        }
      `}</style>
    </div>
  );
}
