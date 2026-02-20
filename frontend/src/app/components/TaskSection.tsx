"use client";

import { useState, useRef, useEffect } from "react";

export interface Task {
  id: string;
  section: string;
  title: string;
  done: boolean;
  priority: string;  // "important" | "reminder" | "optional" | ""
  tag: string;       // "work" | "learning" | "task" | "others" | ""
  created_at: string;
  done_at: string | null;
}

interface TaskSectionProps {
  title: string;
  section: string;
  tasks: Task[];
  isDark: boolean;
  onAdd: (section: string, title: string, priority: string, tag: string) => Promise<void>;
  onToggle: (id: string, done: boolean) => Promise<void>;
  onEdit: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

// ── Icons ──────────────────────────────────────────────────────────────────

function PlusIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
function PencilIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
function TrashIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function XIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ── Constants ──────────────────────────────────────────────────────────────

const PRIORITIES = [
  { id: "important", label: "Important", color: "#ef4444" },
  { id: "reminder",  label: "Reminder",  color: "#f59e0b" },
  { id: "optional",  label: "Optional",  color: "#94a3b8" },
] as const;

const TAGS = [
  { id: "work",     emoji: "💼", label: "Work" },
  { id: "learning", emoji: "📚", label: "Learning" },
  { id: "task",     emoji: "✅", label: "Task" },
  { id: "others",   emoji: "🏷️", label: "Others" },
] as const;

function priorityColor(p: string) {
  return PRIORITIES.find((x) => x.id === p)?.color ?? null;
}

function tagEmoji(t: string) {
  return TAGS.find((x) => x.id === t)?.emoji ?? null;
}

function formatDoneDate(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ── TaskItem ───────────────────────────────────────────────────────────────

function TaskItem({
  task, isDark, showDone,
  onToggle, onEdit, onDelete,
}: {
  task: Task; isDark: boolean; showDone: boolean;
  onToggle: (id: string, done: boolean) => Promise<void>;
  onEdit: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(task.title);
  const [hovered, setHovered] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

  const handleEditSubmit = async () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== task.title) await onEdit(task.id, trimmed);
    else setEditValue(task.title);
    setEditing(false);
  };

  const pColor = priorityColor(task.priority);
  const emoji = tagEmoji(task.tag);

  return (
    <div
      className={`group flex items-start gap-2 px-3 py-2 rounded-lg transition-colors duration-100 ${
        isDark ? "hover:bg-[#232323]" : "hover:bg-[#EDE9E3]"
      }`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Priority dot */}
      <div className="flex-shrink-0 flex items-center h-5 mt-0.5">
        {pColor ? (
          <div className="w-1.5 h-1.5 rounded-full mr-1" style={{ background: pColor }} />
        ) : (
          <div className="w-1.5 h-1.5 mr-1" />
        )}
      </div>

      {/* Checkbox */}
      <button
        onClick={() => onToggle(task.id, !task.done)}
        className={`flex-shrink-0 w-4 h-4 mt-0.5 rounded-full border-2 flex items-center justify-center transition-all duration-150 ${
          task.done
            ? "bg-accent border-accent text-white"
            : isDark
            ? "border-[#444] hover:border-accent"
            : "border-[#C8C2BA] hover:border-accent"
        }`}
      >
        {task.done && <CheckIcon />}
      </button>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {editing ? (
          <div className="flex items-center gap-1.5">
            <input
              ref={inputRef}
              type="text"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleEditSubmit();
                if (e.key === "Escape") { setEditValue(task.title); setEditing(false); }
              }}
              onBlur={handleEditSubmit}
              className={`flex-1 text-sm bg-transparent border-b pb-px focus:outline-none ${
                isDark ? "text-[#f0f0f0] border-accent" : "text-[#2F2B26] border-accent"
              }`}
              style={{ userSelect: "text" }}
            />
            <button onMouseDown={(e) => { e.preventDefault(); handleEditSubmit(); }} className="text-accent flex-shrink-0">
              <CheckIcon />
            </button>
            <button onMouseDown={(e) => { e.preventDefault(); setEditValue(task.title); setEditing(false); }}
              className={`flex-shrink-0 ${isDark ? "text-[#555]" : "text-[#C0BAB2]"}`}>
              <XIcon />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-sm leading-snug ${
              task.done
                ? isDark ? "line-through text-[#444]" : "line-through text-[#C4BEB6]"
                : isDark ? "text-[#e0e0e0]" : "text-[#2F2B26]"
            }`}>
              {task.title}
            </span>
            {emoji && (
              <span className="text-xs leading-none flex-shrink-0">{emoji}</span>
            )}
          </div>
        )}

        {/* Done date */}
        {showDone && task.done_at && (
          <p className={`text-[10px] mt-0.5 ${isDark ? "text-[#444]" : "text-[#B0A898]"}`}>
            Done {formatDoneDate(task.done_at)}
          </p>
        )}
      </div>

      {/* Actions (only on active tasks) */}
      {!showDone && !editing && (
        <div className={`flex items-center gap-0.5 mt-0.5 flex-shrink-0 transition-opacity duration-100 ${hovered ? "opacity-100" : "opacity-0"}`}>
          <button
            onClick={() => { setEditValue(task.title); setEditing(true); }}
            className={`p-1 rounded transition-colors ${isDark ? "text-[#555] hover:text-[#aaa]" : "text-[#C0BAB2] hover:text-[#7a7168]"}`}
          >
            <PencilIcon />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className={`p-1 rounded transition-colors ${isDark ? "text-[#555] hover:text-red-400" : "text-[#C0BAB2] hover:text-red-400"}`}
          >
            <TrashIcon />
          </button>
        </div>
      )}
    </div>
  );
}

// ── TaskSection ────────────────────────────────────────────────────────────

export default function TaskSection({
  title, section, tasks, isDark,
  onAdd, onToggle, onEdit, onDelete,
}: TaskSectionProps) {
  const [tab, setTab] = useState<"active" | "done">("active");
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newPriority, setNewPriority] = useState("");
  const [newTag, setNewTag] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const activeTasks = tasks.filter((t) => !t.done);
  const doneTasks = tasks.filter((t) => t.done);
  const atMax = activeTasks.length >= 10;

  useEffect(() => { if (adding) inputRef.current?.focus(); }, [adding]);

  const startAdding = () => {
    setAdding(true);
    setTab("active");
  };

  const handleAdd = async () => {
    const trimmed = newTitle.trim();
    if (!trimmed) { setAdding(false); return; }
    await onAdd(section, trimmed, newPriority, newTag);
    setNewTitle("");
    setNewPriority("");
    setNewTag("");
    setAdding(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleAdd();
    if (e.key === "Escape") { setNewTitle(""); setAdding(false); }
  };

  return (
    <div className="mb-1">
      {/* Section header */}
      <div className="flex items-center gap-2 px-3 py-2">
        {/* Title + count */}
        <span className={`text-xs font-semibold uppercase tracking-wider ${isDark ? "text-[#555]" : "text-[#A09585]"}`}>
          {title}
        </span>
        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium flex-shrink-0 ${
          atMax && tab === "active"
            ? "bg-red-500/10 text-red-400"
            : isDark ? "bg-[#252525] text-[#555]" : "bg-[#E6E1DA] text-[#A09585]"
        }`}>
          {activeTasks.length}/10
        </span>

        {/* Active / Done tabs */}
        <div className={`flex items-center rounded-md overflow-hidden border text-[10px] font-medium flex-shrink-0 ${
          isDark ? "border-[#2a2a2a]" : "border-[#DDD9D2]"
        }`}>
          <button
            onClick={() => setTab("active")}
            className={`px-2 py-0.5 transition-colors ${
              tab === "active"
                ? "bg-accent text-white"
                : isDark ? "text-[#555] hover:text-[#aaa]" : "text-[#A09585] hover:text-[#5a5249]"
            }`}
          >
            Active
          </button>
          <button
            onClick={() => setTab("done")}
            className={`px-2 py-0.5 transition-colors ${
              tab === "done"
                ? "bg-accent text-white"
                : isDark ? "text-[#555] hover:text-[#aaa]" : "text-[#A09585] hover:text-[#5a5249]"
            }`}
          >
            Done{doneTasks.length > 0 ? ` ${doneTasks.length}` : ""}
          </button>
        </div>

        {/* Add button */}
        {tab === "active" && !atMax && !adding && (
          <button
            onClick={startAdding}
            className={`ml-auto flex items-center gap-1 text-xs px-2 py-1 rounded-md transition-colors ${
              isDark ? "text-[#555] hover:text-accent hover:bg-[#222]" : "text-[#B0A898] hover:text-accent hover:bg-[#E6E1DA]"
            }`}
          >
            <PlusIcon /><span>Add</span>
          </button>
        )}
      </div>

      {/* Task list */}
      <div className="px-1">
        {tab === "active" && (
          <>
            {activeTasks.length === 0 && !adding && (
              <button
                onClick={startAdding}
                className={`w-full text-left text-xs px-3 py-2 rounded-lg transition-colors ${
                  isDark
                    ? "text-[#333] hover:text-[#555] hover:bg-[#1e1e1e]"
                    : "text-[#C4BEB6] hover:text-[#A09585] hover:bg-[#EDE9E3]"
                }`}
              >
                + No tasks yet — click to add
              </button>
            )}

            {activeTasks.map((task) => (
              <TaskItem key={task.id} task={task} isDark={isDark} showDone={false}
                onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
            ))}

            {/* Add form */}
            {adding && (
              <div className={`rounded-lg px-3 py-2 mb-1 ${isDark ? "bg-[#1e1e1e]" : "bg-[#EDE9E3]"}`}>
                {/* Text input row */}
                <div className="flex items-center gap-2">
                  <div className={`flex-shrink-0 w-4 h-4 rounded-full border-2 ${isDark ? "border-[#333]" : "border-[#C8C2BA]"}`} />
                  <input
                    ref={inputRef}
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="New task…"
                    className={`flex-1 text-sm bg-transparent focus:outline-none placeholder:opacity-40 ${
                      isDark ? "text-[#e0e0e0]" : "text-[#2F2B26]"
                    }`}
                    style={{ userSelect: "text" }}
                  />
                  <button
                    onMouseDown={(e) => { e.preventDefault(); handleAdd(); }}
                    className="flex-shrink-0 text-accent"
                  >
                    <CheckIcon />
                  </button>
                  <button
                    onMouseDown={(e) => { e.preventDefault(); setNewTitle(""); setAdding(false); }}
                    className={`flex-shrink-0 ${isDark ? "text-[#555]" : "text-[#C0BAB2]"}`}
                  >
                    <XIcon />
                  </button>
                </div>

                {/* Priority + Tag row */}
                <div className="flex items-center gap-3 mt-2 pl-6">
                  {/* Priority pills */}
                  <div className="flex items-center gap-1">
                    {PRIORITIES.map((p) => (
                      <button
                        key={p.id}
                        onMouseDown={(e) => { e.preventDefault(); setNewPriority(newPriority === p.id ? "" : p.id); }}
                        title={p.label}
                        className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium transition-all border ${
                          newPriority === p.id
                            ? "text-white border-transparent"
                            : isDark ? "border-[#333] text-[#555] hover:text-[#888]" : "border-[#DDD9D2] text-[#B0A898] hover:text-[#7a7168]"
                        }`}
                        style={newPriority === p.id ? { background: p.color, borderColor: p.color } : {}}
                      >
                        <span className="w-1.5 h-1.5 rounded-full inline-block flex-shrink-0" style={{ background: p.color }} />
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {/* Tag icons */}
                  <div className="flex items-center gap-0.5">
                    {TAGS.map((t) => (
                      <button
                        key={t.id}
                        onMouseDown={(e) => { e.preventDefault(); setNewTag(newTag === t.id ? "" : t.id); }}
                        title={t.label}
                        className={`w-6 h-6 flex items-center justify-center rounded text-sm transition-all ${
                          newTag === t.id
                            ? "bg-accent/20 ring-1 ring-accent"
                            : isDark ? "hover:bg-[#2a2a2a]" : "hover:bg-[#E6E1DA]"
                        }`}
                      >
                        {t.emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {tab === "done" && (
          <>
            {doneTasks.length === 0 ? (
              <p className={`text-xs px-3 py-2 ${isDark ? "text-[#333]" : "text-[#C4BEB6]"}`}>
                Nothing done yet
              </p>
            ) : (
              doneTasks.map((task) => (
                <TaskItem key={task.id} task={task} isDark={isDark} showDone={true}
                  onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}
