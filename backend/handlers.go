package main

import (
	"encoding/json"
	"net/http"
	"strings"
)

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func registerHandlers(mux *http.ServeMux, store *Store) {
	// GET  /api/tasks?section=daily
	// POST /api/tasks  {"section":"daily","title":"...","priority":"important","tag":"work"}
	mux.HandleFunc("/api/tasks", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			section := r.URL.Query().Get("section")
			if section == "" {
				writeError(w, http.StatusBadRequest, "section required")
				return
			}
			tasks := store.GetTasks(section)
			writeJSON(w, http.StatusOK, tasks)

		case http.MethodPost:
			var body struct {
				Section  string `json:"section"`
				Title    string `json:"title"`
				Priority string `json:"priority"`
				Tag      string `json:"tag"`
			}
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				writeError(w, http.StatusBadRequest, "invalid body")
				return
			}
			if body.Title == "" || body.Section == "" {
				writeError(w, http.StatusBadRequest, "section and title required")
				return
			}
			task, err := store.AddTask(body.Section, body.Title, body.Priority, body.Tag)
			if err != nil {
				writeError(w, http.StatusBadRequest, err.Error())
				return
			}
			writeJSON(w, http.StatusCreated, task)

		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
	})

	// PUT    /api/tasks/{id}  {"title":"...","done":true,"priority":"important","tag":"work"}
	// DELETE /api/tasks/{id}
	mux.HandleFunc("/api/tasks/", func(w http.ResponseWriter, r *http.Request) {
		id := strings.TrimPrefix(r.URL.Path, "/api/tasks/")
		if id == "" {
			writeError(w, http.StatusBadRequest, "id required")
			return
		}

		switch r.Method {
		case http.MethodPut:
			var body struct {
				Title    *string `json:"title"`
				Done     *bool   `json:"done"`
				Priority *string `json:"priority"`
				Tag      *string `json:"tag"`
			}
			if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
				writeError(w, http.StatusBadRequest, "invalid body")
				return
			}
			task, err := store.UpdateTask(id, body.Title, body.Done, body.Priority, body.Tag)
			if err != nil {
				writeError(w, http.StatusNotFound, err.Error())
				return
			}
			writeJSON(w, http.StatusOK, task)

		case http.MethodDelete:
			if err := store.DeleteTask(id); err != nil {
				writeError(w, http.StatusNotFound, err.Error())
				return
			}
			w.WriteHeader(http.StatusNoContent)

		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
	})

	// GET /api/settings
	// PUT /api/settings {"theme":"dark"}
	mux.HandleFunc("/api/settings", func(w http.ResponseWriter, r *http.Request) {
		switch r.Method {
		case http.MethodGet:
			writeJSON(w, http.StatusOK, store.GetSettings())

		case http.MethodPut:
			var s Settings
			if err := json.NewDecoder(r.Body).Decode(&s); err != nil {
				writeError(w, http.StatusBadRequest, "invalid body")
				return
			}
			if s.Theme != "dark" && s.Theme != "light" {
				writeError(w, http.StatusBadRequest, "theme must be dark or light")
				return
			}
			if err := store.UpdateSettings(s); err != nil {
				writeError(w, http.StatusInternalServerError, err.Error())
				return
			}
			writeJSON(w, http.StatusOK, s)

		default:
			w.WriteHeader(http.StatusMethodNotAllowed)
		}
	})
}
