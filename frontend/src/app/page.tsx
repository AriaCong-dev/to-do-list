"use client";

import { useEffect, useState, useCallback } from "react";
import Sidebar from "./components/Sidebar";
import TaskSection, { Task } from "./components/TaskSection";

type View = "daily-weekly" | "monthly" | "yearly";
type Theme = "dark" | "light";

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}:47833`
    : "http://localhost:47833");

const SECTIONS = ["daily", "weekly", "monthly", "yearly"] as const;
type Section = (typeof SECTIONS)[number];

export default function Home() {
  const [theme, setTheme] = useState<Theme>("dark");
  const [view, setView] = useState<View>("daily-weekly");
  const [tasks, setTasks] = useState<Record<Section, Task[]>>({
    daily: [],
    weekly: [],
    monthly: [],
    yearly: [],
  });
  const [loading, setLoading] = useState(true);

  const isDark = theme === "dark";

  // Load settings + all tasks on mount
  useEffect(() => {
    async function init() {
      try {
        const [settingsRes, ...taskResults] = await Promise.all([
          fetch(`${API}/api/settings`),
          ...SECTIONS.map((s) => fetch(`${API}/api/tasks?section=${s}`)),
        ]);

        if (settingsRes.ok) {
          const settings = await settingsRes.json();
          if (settings.theme === "dark" || settings.theme === "light") {
            setTheme(settings.theme);
          }
        }

        const newTasks: Record<Section, Task[]> = {
          daily: [],
          weekly: [],
          monthly: [],
          yearly: [],
        };
        for (let i = 0; i < SECTIONS.length; i++) {
          if (taskResults[i].ok) {
            newTasks[SECTIONS[i]] = await taskResults[i].json();
          }
        }
        setTasks(newTasks);
      } catch (err) {
        console.error("Init error:", err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const handleThemeToggle = useCallback(async () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    await fetch(`${API}/api/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: next }),
    });
  }, [theme]);

  const handleAdd = useCallback(async (section: Section, title: string, priority: string, tag: string) => {
    const res = await fetch(`${API}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section, title, priority, tag }),
    });
    if (res.ok) {
      const task: Task = await res.json();
      setTasks((prev) => ({
        ...prev,
        [section]: [...prev[section], task],
      }));
    }
  }, []);

  const handleToggle = useCallback(async (id: string, done: boolean) => {
    const res = await fetch(`${API}/api/tasks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done }),
    });
    if (res.ok) {
      const updated: Task = await res.json();
      setTasks((prev) => {
        const section = updated.section as Section;
        return {
          ...prev,
          [section]: prev[section].map((t) => (t.id === id ? updated : t)),
        };
      });
    }
  }, []);

  const handleEdit = useCallback(async (id: string, title: string) => {
    const res = await fetch(`${API}/api/tasks/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    if (res.ok) {
      const updated: Task = await res.json();
      setTasks((prev) => {
        const section = updated.section as Section;
        return {
          ...prev,
          [section]: prev[section].map((t) => (t.id === id ? updated : t)),
        };
      });
    }
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    // Find which section this task is in
    let foundSection: Section | null = null;
    for (const s of SECTIONS) {
      if (tasks[s].some((t) => t.id === id)) {
        foundSection = s;
        break;
      }
    }
    const res = await fetch(`${API}/api/tasks/${id}`, { method: "DELETE" });
    if (res.ok && foundSection) {
      setTasks((prev) => ({
        ...prev,
        [foundSection!]: prev[foundSection!].filter((t) => t.id !== id),
      }));
    }
  }, [tasks]);

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center h-screen ${
          isDark ? "bg-[#111] text-[#333]" : "bg-[#F7F6F3] text-[#c5bfb8]"
        }`}
      >
        <div className="w-5 h-5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  const sectionProps = {
    isDark,
    onAdd: handleAdd as (section: string, title: string, priority: string, tag: string) => Promise<void>,
    onToggle: handleToggle,
    onEdit: handleEdit,
    onDelete: handleDelete,
  };

  return (
    <div className={isDark ? "dark" : ""}>
      <div
        className={`flex h-screen theme-transition ${
          isDark ? "bg-[#111111] text-[#e0e0e0]" : "bg-[#F7F6F3] text-[#2F2B26]"
        }`}
      >
        <Sidebar
          view={view}
          onViewChange={setView}
          theme={theme}
          onThemeToggle={handleThemeToggle}
        />

        <main className="flex-1 overflow-hidden flex flex-col">
          {view === "daily-weekly" && (
            <div className="flex-1 overflow-y-auto scroll-area py-3">
              {/* Daily */}
              <TaskSection
                title="Daily"
                section="daily"
                tasks={tasks.daily}
                {...sectionProps}
              />

              {/* Divider */}
              <div
                className={`mx-3 my-2 border-t ${
                  isDark ? "border-[#1e1e1e]" : "border-[#E0DCD5]"
                }`}
              />

              {/* Weekly */}
              <TaskSection
                title="Weekly"
                section="weekly"
                tasks={tasks.weekly}
                {...sectionProps}
              />
            </div>
          )}

          {view === "monthly" && (
            <div className="flex-1 overflow-y-auto scroll-area py-3">
              <div
                className={`px-3 pb-2 pt-1 text-[11px] font-medium uppercase tracking-widest ${
                  isDark ? "text-[#444]" : "text-[#B0A898]"
                }`}
              >
                This Month
              </div>
              <TaskSection
                title="Monthly"
                section="monthly"
                tasks={tasks.monthly}
                {...sectionProps}
              />
            </div>
          )}

          {view === "yearly" && (
            <div className="flex-1 overflow-y-auto scroll-area py-3">
              <div
                className={`px-3 pb-2 pt-1 text-[11px] font-medium uppercase tracking-widest ${
                  isDark ? "text-[#444]" : "text-[#B0A898]"
                }`}
              >
                {new Date().getFullYear()} Goals
              </div>
              <TaskSection
                title="Yearly"
                section="yearly"
                tasks={tasks.yearly}
                {...sectionProps}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
