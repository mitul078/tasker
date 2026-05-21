import { useState, useEffect, useCallback, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { getTodayTasks, createTask, updateTask, deleteTask } from '../lib/api';

const PRIORITY = {
  high:   { label: 'HIGH',   color: 'var(--priority-high)',   bg: 'var(--priority-high-light)',   border: 'var(--priority-high-border)' },
  medium: { label: 'MED',    color: 'var(--priority-medium)', bg: 'var(--priority-medium-light)', border: 'var(--priority-medium-border)' },
  low:    { label: 'LOW',    color: 'var(--priority-low)',    bg: 'var(--priority-low-light)',    border: 'var(--priority-low-border)' },
};
const PRIO_ORDER = { high: 0, medium: 1, low: 2 };

function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return PRIO_ORDER[a.priority] - PRIO_ORDER[b.priority];
  });
}

function getMessage(pct, total) {
  if (total === 0) return 'What will you conquer today?';
  if (pct === 100) return 'Mission complete. Outstanding.';
  if (pct >= 75)   return 'Almost there. Finish strong.';
  if (pct >= 50)   return "Past halfway. Don't stop.";
  if (pct >= 25)   return 'Finding your rhythm.';
  if (pct > 0)     return 'Good start. Keep moving.';
  return 'Time to begin.';
}

function useTimeLeft() {
  const [timeLeft, setTimeLeft] = useState('');
  useEffect(() => {
    const update = () => {
      const now = new Date(), end = new Date();
      end.setHours(23, 59, 59, 999);
      const d = end - now;
      setTimeLeft(`${Math.floor(d / 3600000)}h ${Math.floor((d % 3600000) / 60000)}m`);
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);
  return timeLeft;
}

export default function Home() {
  const [tasks,      setTasks]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [showAdd,    setShowAdd]    = useState(false);
  const [newTask,    setNewTask]    = useState({ title: '', description: '', priority: 'medium' });
  const [adding,     setAdding]     = useState(false);
  const [todayLabel, setTodayLabel] = useState('');
  const [justDone,   setJustDone]   = useState(null);
  const titleRef = useRef(null);
  const timeLeft = useTimeLeft();

  const load = useCallback(async () => {
    try {
      setTasks(await getTodayTasks());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    setTodayLabel(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));
  }, [load]);

  useEffect(() => {
    if (showAdd) setTimeout(() => titleRef.current?.focus(), 80);
  }, [showAdd]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && showAdd) { setShowAdd(false); return; }
      if (e.key === 'n' && !showAdd &&
        document.activeElement.tagName !== 'INPUT' &&
        document.activeElement.tagName !== 'TEXTAREA') {
        e.preventDefault(); setShowAdd(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAdd]);

  const completed = tasks.filter(t => t.completed).length;
  const total     = tasks.length;
  const pct       = total ? Math.round((completed / total) * 100) : 0;
  const allDone   = total > 0 && completed === total;
  const sorted    = sortTasks(tasks);

  const handleToggle = async (task) => {
    const next = !task.completed;
    setTasks(p => p.map(t => t._id === task._id ? { ...t, completed: next } : t));
    if (next) { setJustDone(task._id); setTimeout(() => setJustDone(null), 1000); }
    try { await updateTask(task._id, { completed: next }); }
    catch { setTasks(p => p.map(t => t._id === task._id ? { ...t, completed: task.completed } : t)); }
  };

  const handleDelete = async (id) => {
    setTasks(p => p.filter(t => t._id !== id));
    try { await deleteTask(id); } catch { load(); }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim() || adding) return;
    setAdding(true);
    try {
      const task = await createTask(newTask);
      setTasks(p => [...p, task]);
      setNewTask({ title: '', description: '', priority: 'medium' });
      setShowAdd(false);
    } catch (e) { console.error(e); }
    finally { setAdding(false); }
  };

  return (
    <>
      <Head>
        <title>Daily — Mission Board</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="app">
        {/* ── Nav ─────────────────────────────────────────── */}
        <header className="nav">
          <div className="nav-inner">
            <div className="nav-brand"><span className="dot">◆</span>DAILY</div>
            <span className="nav-date">{todayLabel}</span>
            <Link href="/history" className="nav-link">Records <span className="arr">→</span></Link>
          </div>
        </header>

        <main className="main">
          {/* ── Hero ────────────────────────────────────────── */}
          <section className="hero">
            <div className="hero-row">
              <div className="counter-block">
                <span className="counter-num">{completed}</span>
                <div className="counter-meta">
                  <span className="c-of">of {total}</span>
                  <span className="c-lbl">{total === 1 ? 'task' : 'tasks'} done</span>
                </div>
              </div>
              <div className="time-block">
                <span className="time-num">{timeLeft}</span>
                <span className="time-lbl">until midnight</span>
              </div>
            </div>

            <p className={`hero-msg ${allDone ? 'msg-done' : ''}`}>
              {allDone && <span className="flag">🏁 </span>}
              {getMessage(pct, total)}
            </p>

            {total > 0 && (
              <div className="pbar-row">
                <div className="pbar-track">
                  <div className="pbar-fill" style={{
                    width: `${pct}%`,
                    background: allDone ? 'var(--success)' : 'var(--accent)',
                  }} />
                </div>
                <span className="pbar-pct">{pct}%</span>
              </div>
            )}
          </section>

          <div className="rule" />

          {/* ── Board ────────────────────────────────────────── */}
          <section className="board">
            {loading ? (
              <div className="loading">
                {[88, 64, 76].map((h, i) => (
                  <div key={i} className="skel" style={{ height: h, animationDelay: `${i * 100}ms` }} />
                ))}
              </div>
            ) : total === 0 ? (
              <div className="empty">
                <p className="empty-h">No tasks yet.</p>
                <p className="empty-s">Start your mission. Press <kbd>N</kbd> to add.</p>
              </div>
            ) : (
              <ul>
                {sorted.map((task, i) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    index={i}
                    isJustDone={justDone === task._id}
                    onToggle={handleToggle}
                    onDelete={handleDelete}
                  />
                ))}
              </ul>
            )}

            <button className="add-btn" onClick={() => setShowAdd(true)}>
              <span className="add-plus">+</span>
              Add Task
              <kbd className="add-kbd">N</kbd>
            </button>
          </section>
        </main>
      </div>

      {/* ── Modal ────────────────────────────────────────────── */}
      {showAdd && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setShowAdd(false)}>
          <div className="modal">
            <div className="modal-head">
              <div>
                <p className="modal-eye">NEW TASK</p>
                <h2 className="modal-title">Add to today's mission</h2>
              </div>
              <button className="modal-x" onClick={() => setShowAdd(false)}>×</button>
            </div>
            <form onSubmit={handleAdd} className="form">
              <div className="field">
                <label className="f-lbl" htmlFor="t-title">TITLE</label>
                <input id="t-title" ref={titleRef} className="f-input" type="text"
                  placeholder="What needs to be done today?"
                  value={newTask.title}
                  onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))}
                  required maxLength={200} />
              </div>
              <div className="field">
                <label className="f-lbl" htmlFor="t-desc">DESCRIPTION <span className="f-opt">optional</span></label>
                <input id="t-desc" className="f-input" type="text"
                  placeholder="Add context or notes…"
                  value={newTask.description}
                  onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))}
                  maxLength={500} />
              </div>
              <div className="field">
                <label className="f-lbl">PRIORITY</label>
                <div className="prio-row">
                  {['high','medium','low'].map(p => {
                    const pr = PRIORITY[p];
                    const active = newTask.priority === p;
                    return (
                      <button key={p} type="button"
                        className={`prio-btn ${active ? 'prio-active' : ''}`}
                        style={active ? { color: pr.color, background: pr.bg, borderColor: pr.border } : {}}
                        onClick={() => setNewTask(x => ({ ...x, priority: p }))}>
                        {pr.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button type="submit" className="submit" disabled={adding || !newTask.title.trim()}>
                {adding ? <><span className="spin" />Adding…</> : '+ Add to Mission Board'}
              </button>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .app { min-height: 100vh; }

        /* Nav */
        .nav {
          position: sticky; top: 0; z-index: 100;
          background: rgba(15,15,14,0.90);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--border);
        }
        .nav-inner {
          max-width: var(--max-w); margin: 0 auto;
          padding: 0 32px; height: 52px;
          display: flex; align-items: center;
        }
        .nav-brand {
          font-size: 11px; font-weight: 700; letter-spacing: .18em;
          color: var(--text-primary); display: flex; align-items: center; gap: 7px;
        }
        .dot { font-size: 7px; color: var(--accent); }
        .nav-date { flex: 1; text-align: center; font-size: 12px; color: var(--text-secondary); font-weight: 400; }
        .nav-link {
          font-size: 12px; font-weight: 500; color: var(--text-secondary);
          letter-spacing: .06em; transition: color .15s; display: flex; align-items: center; gap: 4px;
        }
        .nav-link:hover { color: var(--text-primary); }
        .arr { transition: transform .15s; }
        .nav-link:hover .arr { transform: translateX(3px); }

        /* Main */
        .main { max-width: var(--max-w); margin: 0 auto; padding: 0 32px 80px; }

        /* Hero */
        .hero { padding: 48px 0 36px; animation: fadeUp .5s var(--ease) both; }
        .hero-row { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 18px; }
        .counter-block { display: flex; align-items: baseline; gap: 14px; }
        .counter-num {
          font-size: clamp(64px, 10vw, 96px); font-weight: 300; line-height: 1;
          color: var(--text-primary); letter-spacing: -.04em; transition: color .4s;
        }
        .counter-meta { display: flex; flex-direction: column; gap: 2px; padding-bottom: 8px; }
        .c-of { font-size: 13px; font-weight: 500; color: var(--text-secondary); }
        .c-lbl { font-size: 10px; letter-spacing: .1em; color: var(--text-muted); text-transform: uppercase; }
        .time-block { text-align: right; padding-bottom: 8px; }
        .time-num { display: block; font-size: 20px; font-weight: 300; color: var(--text-secondary); letter-spacing: -.02em; }
        .time-lbl { font-size: 10px; letter-spacing: .08em; color: var(--text-muted); text-transform: uppercase; }

        .hero-msg {
          font-size: clamp(16px, 2.5vw, 22px); font-weight: 300; color: var(--text-secondary);
          margin-bottom: 22px; letter-spacing: -.01em; transition: color .4s;
        }
        .msg-done { color: var(--success); }
        .flag { font-style: normal; }

        .pbar-row { display: flex; align-items: center; gap: 14px; }
        .pbar-track { flex: 1; height: 2px; background: var(--border-mid); }
        .pbar-fill { height: 2px; transition: width .7s var(--ease), background .5s; }
        .pbar-pct { font-size: 10px; font-weight: 600; letter-spacing: .1em; color: var(--text-muted); min-width: 34px; text-align: right; }

        /* Rule */
        .rule { height: 1px; background: var(--border); }

        /* Board */
        .board { animation: fadeUp .5s .08s var(--ease) both; }
        .loading { padding: 20px 0; display: flex; flex-direction: column; gap: 1px; }
        .skel {
          background: linear-gradient(90deg, var(--bg-card) 25%, var(--bg-hover) 50%, var(--bg-card) 75%);
          background-size: 200% 100%; animation: shimmer 1.6s infinite;
        }

        /* Empty */
        .empty { padding: 60px 0; text-align: center; }
        .empty-h { font-size: 24px; font-weight: 300; color: var(--text-secondary); margin-bottom: 10px; }
        .empty-s { font-size: 13px; color: var(--text-muted); }
        .empty-s kbd {
          padding: 2px 6px; background: var(--bg-card);
          border: 1px solid var(--border-mid); border-radius: 3px;
          font-size: 11px; color: var(--text-secondary);
        }

        /* Add button */
        .add-btn {
          width: 100%; padding: 17px 24px;
          display: flex; align-items: center; gap: 10px;
          font-size: 12px; font-weight: 500; letter-spacing: .08em;
          color: var(--text-muted); background: transparent;
          border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
          transition: all .15s; margin-top: -1px;
        }
        .add-btn:hover { background: var(--bg-hover); color: var(--text-primary); }
        .add-plus { font-size: 16px; font-weight: 300; color: var(--accent); line-height: 1; }
        .add-kbd {
          margin-left: auto; padding: 2px 7px;
          background: var(--bg-active); border: 1px solid var(--border-mid);
          border-radius: 3px; font-size: 10px; color: var(--text-muted);
        }

        /* Overlay */
        .overlay {
          position: fixed; inset: 0; z-index: 200;
          background: rgba(0,0,0,0.7); backdrop-filter: blur(6px);
          display: flex; align-items: center; justify-content: center; padding: 24px;
          animation: fadeUp .2s var(--ease) both;
        }

        /* Modal */
        .modal {
          background: var(--bg-elevated); border: 1px solid var(--border-mid);
          width: 100%; max-width: 500px; padding: 28px 32px;
          animation: slideDown .22s var(--ease) both;
          box-shadow: 0 32px 80px rgba(0,0,0,0.6);
        }
        .modal-head { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 26px; }
        .modal-eye { font-size: 10px; font-weight: 600; letter-spacing: .14em; color: var(--accent); margin-bottom: 4px; }
        .modal-title { font-size: 22px; font-weight: 300; color: var(--text-primary); letter-spacing: -.02em; }
        .modal-x {
          font-size: 20px; line-height: 1; color: var(--text-muted);
          padding: 4px 8px; transition: color .1s, background .1s; border-radius: 3px;
        }
        .modal-x:hover { color: var(--text-primary); background: var(--bg-hover); }

        /* Form */
        .form { display: flex; flex-direction: column; gap: 18px; }
        .field { display: flex; flex-direction: column; gap: 6px; }
        .f-lbl {
          font-size: 10px; font-weight: 600; letter-spacing: .12em; color: var(--text-muted);
          display: flex; align-items: center; gap: 6px;
        }
        .f-opt { font-weight: 400; letter-spacing: .04em; text-transform: lowercase; color: var(--text-faint); }
        .f-input {
          padding: 10px 13px; background: var(--bg-card); border: 1px solid var(--border);
          color: var(--text-primary); font-size: 14px; font-weight: 400;
          outline: none; transition: border-color .15s, box-shadow .15s;
        }
        .f-input::placeholder { color: var(--text-faint); }
        .f-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-light); }

        .prio-row { display: flex; gap: 8px; }
        .prio-btn {
          padding: 6px 14px; border: 1px solid var(--border); background: transparent;
          font-size: 10px; font-weight: 600; letter-spacing: .1em; color: var(--text-secondary);
          transition: all .15s;
        }
        .prio-btn:hover { background: var(--bg-hover); }

        .submit {
          padding: 12px 18px; background: var(--accent); color: #fff;
          font-size: 12px; font-weight: 600; letter-spacing: .08em;
          transition: background .15s, opacity .15s;
          display: flex; align-items: center; justify-content: center; gap: 8px;
          margin-top: 4px;
        }
        .submit:hover:not(:disabled) { background: var(--accent-hover); }
        .submit:disabled { opacity: .4; cursor: default; }
        .spin {
          width: 11px; height: 11px;
          border: 1.5px solid rgba(255,255,255,.3);
          border-top-color: white; border-radius: 50%;
          animation: spin .7s linear infinite;
        }

        @media (max-width: 600px) {
          .main { padding: 0 18px 60px; }
          .nav-inner { padding: 0 18px; }
          .hero { padding: 32px 0 24px; }
          .hero-row { flex-direction: column; align-items: flex-start; gap: 10px; }
          .modal { padding: 22px 18px; }
        }
      `}</style>
    </>
  );
}

/* ── TaskCard ─────────────────────────────────────────────────── */
function TaskCard({ task, index, isJustDone, onToggle, onDelete }) {
  const [hovered, setHovered] = useState(false);
  const p = PRIORITY[task.priority];

  return (
    <li
      className={`tc ${task.completed ? 'tc-done' : ''} ${isJustDone ? 'tc-popped' : ''}`}
      style={{ animationDelay: `${index * 35}ms` }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {task.priority === 'high' && !task.completed && <div className="hi-bar" />}

      <button
        className={`chk ${task.completed ? 'chk-done' : ''}`}
        onClick={() => onToggle(task)}
        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {task.completed && (
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1 4L3.5 7L9 1" stroke="currentColor" strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      <div className="tc-body">
        <h3 className={`tc-title ${task.completed ? 'tc-title-done' : ''}`}>{task.title}</h3>
        {task.description && <p className="tc-desc">{task.description}</p>}
        {task.completed && task.completedAt && (
          <p className="tc-time">
            Done at {new Date(task.completedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      </div>

      <div className="tc-right">
        <span className="pri-tag" style={{ color: p.color, background: p.bg, borderColor: p.border }}>
          {p.label}
        </span>
        <button
          className="del-btn"
          onClick={() => onDelete(task._id)}
          aria-label="Delete"
          style={{ opacity: hovered ? 1 : 0 }}
        >
          ×
        </button>
      </div>

      <style jsx>{`
        .tc {
          display: flex; align-items: center; gap: 14px;
          padding: 18px 24px; border-bottom: 1px solid var(--border);
          background: transparent; transition: background .12s;
          animation: fadeUp .32s var(--ease) both; position: relative;
        }
        .tc:first-child { border-top: 1px solid var(--border); margin-top: -1px; }
        .tc:hover { background: var(--bg-hover); }
        .tc-done { opacity: .55; }

        .hi-bar {
          position: absolute; left: 0; top: 0; bottom: 0;
          width: 2px; background: var(--priority-high);
        }

        .chk {
          flex-shrink: 0; width: 20px; height: 20px; border-radius: 50%;
          border: 1.5px solid var(--border-mid); display: flex; align-items: center;
          justify-content: center; color: white; transition: all .2s var(--ease);
        }
        .chk:hover { border-color: var(--accent); background: var(--accent-light); }
        .chk-done { background: var(--success); border-color: var(--success); animation: checkPop .3s var(--ease); }
        .chk-done:hover { background: #15803D; border-color: #15803D; }

        .tc-body { flex: 1; min-width: 0; }
        .tc-title {
          font-size: clamp(15px, 2vw, 20px); font-weight: 400;
          color: var(--text-primary); line-height: 1.3;
          letter-spacing: -.01em; word-break: break-word;
        }
        .tc-title-done {
          text-decoration: line-through;
          text-decoration-color: var(--text-muted);
          color: var(--text-muted);
        }
        .tc-desc { font-size: 12px; color: var(--text-secondary); margin-top: 3px; font-weight: 400; }
        .tc-time { font-size: 10px; color: var(--success); letter-spacing: .04em; margin-top: 4px; font-weight: 500; }

        .tc-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
        .pri-tag {
          font-size: 9px; font-weight: 700; letter-spacing: .12em;
          padding: 3px 7px; border: 1px solid; border-radius: 0;
        }
        .del-btn {
          font-size: 17px; line-height: 1; color: var(--text-muted);
          padding: 2px 6px; border-radius: 2px; transition: color .1s, background .1s, opacity .15s;
        }
        .del-btn:hover { color: var(--danger); background: var(--danger-light); }
      `}</style>
    </li>
  );
}
