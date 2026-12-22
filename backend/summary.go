package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net/http"
	"strings"
	"sync"
	"time"
)

type Task struct {
	Title    string  `json:"title"`
	Assignee *string `json:"assignee"`
	Deadline *string `json:"deadline"`
	Source   string  `json:"source"`
}
type Report struct {
	Title   string `json:"title"`
	Summary string `json:"summary"`
	Tasks   []Task `json:"tasks"`
}

func (r Report) valid(text string) bool {
	if strings.TrimSpace(r.Title) == "" || strings.TrimSpace(r.Summary) == "" || r.Tasks == nil {
		return false
	}
	for _, t := range r.Tasks {
		if strings.TrimSpace(t.Title) == "" || strings.TrimSpace(t.Source) == "" || !strings.Contains(text, t.Source) {
			return false
		}
		for _, v := range []*string{t.Assignee, t.Deadline} {
			if v != nil && (strings.TrimSpace(*v) == "" || !strings.Contains(text, *v)) {
				return false
			}
		}
	}
	return true
}

type service func(context.Context, string) (Report, error)
type handler struct {
	summarize service
	mu        sync.Mutex
	reset     time.Time
	used      int
}

// Bound total spending even when the app is behind a shared proxy.
func (h *handler) allow() bool {
	h.mu.Lock()
	defer h.mu.Unlock()
	if time.Now().After(h.reset) {
		h.used = 0
		h.reset = time.Now().Add(time.Minute)
	}
	if h.used >= 10 {
		return false
	}
	h.used++
	return true
}
func (h *handler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	typ, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if typ != "application/json" {
		w.WriteHeader(415)
		return
	}
	var input struct {
		Text string `json:"text"`
	}
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 256<<10))
	dec.DisallowUnknownFields()
	if dec.Decode(&input) != nil || dec.Decode(&struct{}{}) != io.EOF || strings.TrimSpace(input.Text) == "" || len([]rune(input.Text)) > 30000 {
		w.WriteHeader(400)
		return
	}
	if h.summarize == nil {
		w.WriteHeader(503)
		return
	}
	if !h.allow() {
		w.WriteHeader(429)
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 55*time.Second)
	defer cancel()
	report, err := h.summarize(ctx, input.Text)
	if errors.Is(err, errQuota) {
		w.WriteHeader(402)
		return
	}
	if errors.Is(err, errLimited) {
		w.WriteHeader(429)
		return
	}
	if errors.Is(err, errCredentials) {
		w.WriteHeader(503)
		return
	}
	if errors.Is(err, context.DeadlineExceeded) {
		w.WriteHeader(504)
		return
	}
	if err != nil || !report.valid(input.Text) {
		w.WriteHeader(502)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(report)
}
