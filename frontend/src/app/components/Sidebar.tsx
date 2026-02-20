"use client";

type View = "daily-weekly" | "monthly" | "yearly";

interface SidebarProps {
  view: View;
  onViewChange: (v: View) => void;
  theme: "dark" | "light";
  onThemeToggle: () => void;
}

function CalendarDayIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <line x1="8" y1="14" x2="8" y2="14" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function CalendarMonthIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <circle cx="12" cy="16" r="2" fill="currentColor" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

const navItems: { id: View; label: string; icon: React.ReactNode }[] = [
  { id: "daily-weekly", label: "Daily & Weekly", icon: <CalendarDayIcon /> },
  { id: "monthly", label: "Monthly", icon: <CalendarMonthIcon /> },
  { id: "yearly", label: "Yearly Goals", icon: <StarIcon /> },
];

export default function Sidebar({ view, onViewChange, theme, onThemeToggle }: SidebarProps) {
  const isDark = theme === "dark";

  return (
    <div
      className={`flex flex-col items-center py-4 w-14 flex-shrink-0 border-r theme-transition ${
        isDark
          ? "bg-[#161616] border-[#252525]"
          : "bg-[#EDEAE4] border-[#DDD9D2]"
      }`}
    >
      {/* Nav items */}
      <div className="flex flex-col gap-1 flex-1 w-full px-1.5">
        {navItems.map((item) => {
          const isActive = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              title={item.label}
              className={`
                relative flex items-center justify-center w-full h-10 rounded-lg transition-all duration-150
                ${
                  isActive
                    ? "bg-accent text-white shadow-lg shadow-accent/30"
                    : isDark
                    ? "text-[#666] hover:text-[#aaa] hover:bg-[#222]"
                    : "text-[#A09890] hover:text-[#5a5249] hover:bg-[#E4E0D9]"
                }
              `}
            >
              {item.icon}
              {isActive && (
                <span
                  className="absolute right-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-accent rounded-l-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Theme toggle */}
      <button
        onClick={onThemeToggle}
        title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        className={`flex items-center justify-center w-9 h-9 rounded-lg transition-all duration-150 ${
          isDark
            ? "text-[#666] hover:text-[#aaa] hover:bg-[#222]"
            : "text-[#A09890] hover:text-[#5a5249] hover:bg-[#E4E0D9]"
        }`}
      >
        {isDark ? <SunIcon /> : <MoonIcon />}
      </button>
    </div>
  );
}
