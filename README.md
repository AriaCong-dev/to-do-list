# To-Do List — macOS Desktop Widget

A lightweight, native macOS to-do widget built with **Next.js + TypeScript** (frontend), **Go** (backend), and **webview** — packaged as a standalone `.app` you can keep on your desktop alongside your other widgets.

---

## Features

| # | Feature | Details |
|---|---------|---------|
| 1 | **4 sections** | Daily · Weekly · Monthly · Yearly Goals |
| 2 | **3 views** | Daily+Weekly together · Monthly · Yearly (sidebar navigation) |
| 3 | **Per-section limit** | Max 10 active tasks per section |
| 4 | **Priority levels** | Important 🔴 · Reminder 🟡 · Optional 🔵 |
| 5 | **Tags** | 💼 Work · 📚 Learning · ✅ Task · 🏷️ Others |
| 6 | **Done tab** | Per-section Active/Done toggle with completion date |
| 7 | **Inline editing** | Click the pencil icon to rename any task |
| 8 | **Clickable empty state** | Click "No tasks yet" to immediately start adding |
| 9 | **Dark / Light theme** | Toggle in the sidebar; preference persisted |
| 10 | **Persistent storage** | Data saved to `~/Library/Application Support/TodoList/data.json` |
| 11 | **Native macOS app** | Packaged as `TodoList.app` with custom icon |

---

## Requirements

### Runtime
- macOS 12 (Monterey) or later

### Build tools
| Tool | Version | Install |
|------|---------|---------|
| Go | 1.22+ | `brew install go` |
| Node.js | 18+ | `brew install node` |
| Python 3 + Pillow | any | `pip3 install Pillow` (for icon generation) |
| Xcode CLI tools | any | `xcode-select --install` |

---

## Architecture

```
┌─────────────────────────────────────────────┐
│                TodoList.app                 │
│                                             │
│  ┌──────────────────────────────────────┐   │
│  │         Go binary (backend)          │   │
│  │                                      │   │
│  │  • Embeds built Next.js static files │   │
│  │  • Serves HTTP on 127.0.0.1:47833   │   │
│  │  • REST API  /api/tasks  /api/settings│  │
│  │  • Persists JSON to ~/Library/...    │   │
│  │                                      │   │
│  │  ┌────────────────────────────────┐  │   │
│  │  │   webview window (440×640)     │  │   │
│  │  │   renders http://localhost/    │  │   │
│  │  └────────────────────────────────┘  │   │
│  └──────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

### Why this stack?

| Layer | Technology | Reason |
|-------|-----------|--------|
| UI | Next.js 15 + TypeScript | Rapid iteration, static export |
| Styling | Tailwind CSS v3 | Utility-first, no runtime cost |
| Backend | Go 1.22 | Single binary, fast startup, easy embed |
| Window | webview_go | Lightweight native webview (WKWebView on macOS) |
| Packaging | macOS `.app` bundle | Drag-and-drop install, login-item support |

---

## Project Structure

```
to-do-list/
├── Makefile                    # Build orchestration
├── README.md
│
├── backend/                    # Go source
│   ├── go.mod                  # Module: todo-list
│   ├── go.sum
│   ├── main.go                 # Entry point: HTTP server + webview window
│   ├── store.go                # Data model, JSON persistence, CRUD logic
│   └── handlers.go             # REST API route handlers + CORS middleware
│
├── frontend/                   # Next.js source
│   ├── package.json
│   ├── next.config.ts          # Static export (output: "export")
│   ├── tailwind.config.ts      # Custom accent color (#14b8a6 teal)
│   ├── postcss.config.mjs
│   ├── tsconfig.json
│   └── src/app/
│       ├── layout.tsx           # Root HTML layout
│       ├── page.tsx             # Main app: state, API calls, view routing
│       ├── globals.css          # Base styles, scrollbar, checkbox, transitions
│       └── components/
│           ├── Sidebar.tsx      # Left nav (view icons + theme toggle)
│           └── TaskSection.tsx  # Section component: tasks, add form, done tab
│
└── scripts/
    ├── Info.plist              # macOS app bundle metadata
    ├── make_icon.py            # Generates .icns app icon via Pillow
    └── setup-autostart.sh      # LaunchAgent for login autostart
```

---

## Code Explanation

### Backend

#### `backend/main.go`
Entry point. Does three things:
1. Creates the data store (`NewStore()`)
2. Registers HTTP handlers and starts the server on `127.0.0.1:47833`
3. Opens a **webview** window (440×640, resizable) pointing at `http://localhost:47833/`

The built Next.js static files are **embedded** into the Go binary at compile time using `//go:embed all:dist`. This means the final `.app` is a single self-contained binary — no Node.js or separate files needed at runtime.

#### `backend/store.go`
All data lives in one JSON file: `~/Library/Application Support/TodoList/data.json`

**Task model:**
```go
type Task struct {
    ID        string     `json:"id"`
    Section   string     `json:"section"`   // daily | weekly | monthly | yearly
    Title     string     `json:"title"`
    Done      bool       `json:"done"`
    Priority  string     `json:"priority"`  // important | reminder | optional | ""
    Tag       string     `json:"tag"`       // work | learning | task | others | ""
    CreatedAt time.Time  `json:"created_at"`
    DoneAt    *time.Time `json:"done_at,omitempty"` // set when Done flips to true
}
```

Key behaviors:
- **10-item limit** counts only *active* (not done) tasks per section
- `UpdateTask` automatically sets `DoneAt` timestamp when a task is marked done
- All mutations are protected by a `sync.Mutex` for safe concurrent access
- Data is saved synchronously after every write

#### `backend/handlers.go`
RESTful API with CORS middleware:

| Method | Path | Body | Description |
|--------|------|------|-------------|
| `GET` | `/api/tasks?section=daily` | — | List all tasks in a section |
| `POST` | `/api/tasks` | `{section, title, priority, tag}` | Create task |
| `PUT` | `/api/tasks/:id` | `{title?, done?, priority?, tag?}` | Update task (all fields optional) |
| `DELETE` | `/api/tasks/:id` | — | Delete task |
| `GET` | `/api/settings` | — | Get theme setting |
| `PUT` | `/api/settings` | `{theme}` | Update theme (`dark`\|`light`) |

All pointer fields in PUT body (`*string`, `*bool`) mean "only update if present" — standard partial-update pattern.

---

### Frontend

#### `src/app/page.tsx`
Root component. Manages global state:
- `theme` — dark/light, loaded from backend on mount
- `view` — which of the 3 views is active
- `tasks` — `Record<Section, Task[]>` for all 4 sections

Fetches all 4 sections + settings in **parallel** on mount:
```ts
const [settingsRes, ...taskResults] = await Promise.all([
  fetch(`${API}/api/settings`),
  ...SECTIONS.map((s) => fetch(`${API}/api/tasks?section=${s}`)),
]);
```

API base URL resolves dynamically — works in both dev (`npm run dev`) and production (served by Go binary):
```ts
const API = `${window.location.protocol}//${window.location.hostname}:47833`
```

#### `src/app/components/Sidebar.tsx`
Fixed left strip (56px wide). Contains:
- 3 nav icon buttons (Daily/Weekly · Monthly · Yearly) with active teal highlight + right-edge indicator bar
- Theme toggle button at the bottom (sun/moon SVG icon)

#### `src/app/components/TaskSection.tsx`
The most complex component. Each `TaskSection` renders one section (e.g. "Daily") and contains:

**Section header:**
- Section label + `active/10` counter (turns red at limit)
- `[Active] [Done N]` tab toggle
- `+ Add` button (hidden when full or already adding)

**`TaskItem` sub-component:**
- Priority color dot (left of checkbox)
- Circular checkbox button — clicking toggles done state via API
- Task title (strikethrough when done)
- Tag emoji badge
- Hover-reveal edit (pencil) + delete (trash) buttons
- Inline edit mode: replaces title with an input, confirmed with Enter or ✓ button

**Add form (expanded):**
```
[ ○ ] New task…                          [✓] [✗]
      [● Important] [● Reminder] [◌ Optional]  [💼] [📚] [✅] [🏷️]
```
Priority and tag are optional — you can add a task with just a title.

**Done tab:**
Shows completed tasks with their done date (e.g. "Done Feb 20"). Unchecking a done task moves it back to Active.

---

## Design System

| Token | Dark | Light |
|-------|------|-------|
| Background | `#111111` | `#F7F6F3` (warm off-white) |
| Sidebar | `#161616` | `#EDEAE4` |
| Card hover | `#232323` | `#EDE9E3` |
| Border | `#252525` | `#DDD9D2` |
| Text primary | `#e0e0e0` | `#2F2B26` |
| Text muted | `#555` | `#A09585` |
| Accent | `#14b8a6` (teal) | `#14b8a6` (teal) |
| Important | `#ef4444` (red) | same |
| Reminder | `#f59e0b` (amber) | same |
| Optional | `#94a3b8` (slate) | same |

---

## Build & Run

### Development (hot reload)

**Terminal 1 — Go backend:**
```bash
cd to-do-list
make dev-backend
# Starts HTTP server on :47833
```

**Terminal 2 — Next.js frontend:**
```bash
cd to-do-list/frontend
npm run dev
# Opens http://localhost:3002
# API calls go to :47833 automatically
```

### Production build → macOS app

```bash
cd to-do-list
make build
```

This runs three steps:
1. `npm run build` — compiles Next.js to static HTML/JS in `frontend/out/`
2. Copies `frontend/out/` → `backend/dist/` (embedded into Go binary)
3. `go build` — compiles Go binary with embedded frontend
4. Packages `TodoList.app` bundle and generates `.icns` icon

### Launch the app

```bash
open TodoList.app
# or double-click it in Finder
```

### Install system-wide

```bash
# Drag to Applications:
cp -r TodoList.app /Applications/

# OR install with login autostart:
make install-autostart
```

To remove autostart (keep app installed):
```bash
make uninstall-autostart
```

---

## Making it a macOS App with Icon

The build process packages a proper `.app` bundle:

```
TodoList.app/
└── Contents/
    ├── Info.plist          # Bundle ID, name, executable, icon ref
    ├── MacOS/
    │   └── todo-list       # The Go binary (self-contained)
    └── Resources/
        └── AppIcon.icns    # Generated by scripts/make_icon.py
```

**`scripts/Info.plist`** declares:
- `CFBundleIdentifier`: `com.todo-list.app`
- `CFBundleExecutable`: `todo-list`
- `NSHighResolutionCapable`: `true` (Retina support)

**`scripts/make_icon.py`** uses Pillow to draw a purple-on-violet checklist icon at all required sizes (16→1024px) and writes an `.iconset` folder, which `iconutil` converts to `.icns`.

---

## Data Storage

Tasks are stored in plain JSON — easy to inspect or back up:

```
~/Library/Application Support/TodoList/data.json
```

Example:
```json
{
  "tasks": [
    {
      "id": "uuid-here",
      "section": "daily",
      "title": "Buy groceries",
      "done": false,
      "priority": "important",
      "tag": "task",
      "created_at": "2026-02-20T10:00:00Z",
      "done_at": null
    }
  ],
  "settings": {
    "theme": "dark"
  }
}
```

---

## Ports

| App | Port |
|-----|------|
| Countdown Timer | `47832` |
| To-Do List | `47833` |

Both can run simultaneously without conflict.

---

## Clean up build artefacts

```bash
make clean
```

---

## Roadmap / Future Ideas

- [ ] Drag-to-reorder tasks
- [ ] Due dates with overdue indicators
- [ ] Menu bar icon mode
- [ ] iCloud sync
- [ ] Export to CSV / Markdown
