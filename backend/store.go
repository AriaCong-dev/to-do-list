package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"sync"
	"time"

	"github.com/google/uuid"
)

type Task struct {
	ID        string     `json:"id"`
	Section   string     `json:"section"`  // daily, weekly, monthly, yearly
	Title     string     `json:"title"`
	Done      bool       `json:"done"`
	Priority  string     `json:"priority"` // "important" | "reminder" | "optional" | ""
	Tag       string     `json:"tag"`      // "work" | "learning" | "task" | "others" | ""
	CreatedAt time.Time  `json:"created_at"`
	DoneAt    *time.Time `json:"done_at,omitempty"`
}

type Settings struct {
	Theme string `json:"theme"` // "dark" | "light"
}

type Data struct {
	Tasks    []Task   `json:"tasks"`
	Settings Settings `json:"settings"`
}

type Store struct {
	mu   sync.Mutex
	data Data
	path string
}

func NewStore() (*Store, error) {
	dir, err := os.UserConfigDir()
	if err != nil {
		dir = os.TempDir()
	}
	dir = filepath.Join(dir, "TodoList")
	if err := os.MkdirAll(dir, 0755); err != nil {
		return nil, err
	}
	path := filepath.Join(dir, "data.json")
	s := &Store{
		path: path,
		data: Data{Settings: Settings{Theme: "dark"}},
	}
	_ = s.load()
	return s, nil
}

func (s *Store) load() error {
	f, err := os.Open(s.path)
	if err != nil {
		return err
	}
	defer f.Close()
	return json.NewDecoder(f).Decode(&s.data)
}

func (s *Store) save() error {
	b, err := json.MarshalIndent(s.data, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(s.path, b, 0644)
}

func (s *Store) GetTasks(section string) []Task {
	s.mu.Lock()
	defer s.mu.Unlock()
	var tasks []Task
	for _, t := range s.data.Tasks {
		if t.Section == section {
			tasks = append(tasks, t)
		}
	}
	if tasks == nil {
		return []Task{}
	}
	return tasks
}

func (s *Store) AddTask(section, title, priority, tag string) (Task, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	// Count only active (not done) tasks toward the limit
	count := 0
	for _, t := range s.data.Tasks {
		if t.Section == section && !t.Done {
			count++
		}
	}
	if count >= 10 {
		return Task{}, fmt.Errorf("max 10 items per section")
	}
	t := Task{
		ID:        uuid.New().String(),
		Section:   section,
		Title:     title,
		Done:      false,
		Priority:  priority,
		Tag:       tag,
		CreatedAt: time.Now(),
	}
	s.data.Tasks = append(s.data.Tasks, t)
	return t, s.save()
}

func (s *Store) UpdateTask(id string, title *string, done *bool, priority *string, tag *string) (Task, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, t := range s.data.Tasks {
		if t.ID == id {
			if title != nil {
				s.data.Tasks[i].Title = *title
			}
			if done != nil {
				wasDone := s.data.Tasks[i].Done
				s.data.Tasks[i].Done = *done
				if *done && !wasDone {
					now := time.Now()
					s.data.Tasks[i].DoneAt = &now
				} else if !*done {
					s.data.Tasks[i].DoneAt = nil
				}
			}
			if priority != nil {
				s.data.Tasks[i].Priority = *priority
			}
			if tag != nil {
				s.data.Tasks[i].Tag = *tag
			}
			return s.data.Tasks[i], s.save()
		}
	}
	return Task{}, fmt.Errorf("task not found")
}

func (s *Store) DeleteTask(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, t := range s.data.Tasks {
		if t.ID == id {
			s.data.Tasks = append(s.data.Tasks[:i], s.data.Tasks[i+1:]...)
			return s.save()
		}
	}
	return fmt.Errorf("task not found")
}

func (s *Store) GetSettings() Settings {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.data.Settings
}

func (s *Store) UpdateSettings(settings Settings) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.data.Settings = settings
	return s.save()
}
