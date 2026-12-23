package httpapi

import (
	"context"
	"net/http/httptest"
	"strings"
	"testing"

	"test-briefly/internal/meeting"
)

func TestAPI(t *testing.T) {
	calls := 0
	h := NewHandler(func(ctx context.Context, text string) (meeting.Report, error) {
		calls++
		if text == "slow" {
			return meeting.Report{}, context.DeadlineExceeded
		}
		if text == "bad" {
			return meeting.Report{}, nil
		}
		return meeting.Report{Title: "Title", Summary: "Summary", Tasks: []meeting.Task{}}, nil
	})
	for _, tc := range []struct {
		text   string
		status int
	}{{"   ", 400}, {strings.Repeat("я", 30001), 400}, {"ok", 200}, {"slow", 504}, {"bad", 502}} {
		r := httptest.NewRequest("POST", "/api/summarize", strings.NewReader(`{"text":"`+tc.text+`"}`))
		r.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		if w.Code != tc.status {
			t.Error(w.Code, tc.status)
		}
	}
	if calls != 3 {
		t.Fatal(calls)
	}
}
