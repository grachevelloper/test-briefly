package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type transport func(*http.Request) (*http.Response, error)

func (t transport) RoundTrip(r *http.Request) (*http.Response, error) { return t(r) }
func TestLLM(t *testing.T) {
	text := "Релиз в пятницу. Аня подготовит макет."
	client := &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
		var payload struct{ Messages []struct{ Content string } }
		if r.Header.Get("Authorization") != "Bearer test" || json.NewDecoder(r.Body).Decode(&payload) != nil || payload.Messages[1].Content != text {
			t.Fatal("request")
		}
		body := `{"choices":[{"finish_reason":"stop","message":{"content":"{\\"title\\":\\"Релиз\\",\\"summary\\":\\"Релиз в пятницу\\",\\"tasks\\":[{\\"title\\":\\"Подготовить макет\\",\\"assignee\\":\\"Аня\\",\\"deadline\\":null,\\"source\\":\\"Аня подготовит макет\\"}]}"}}]}`
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(strings.ReplaceAll(body, `\\`, `\`)))}, nil
	})}
	result, err := openAI(client, "test", "model")(context.Background(), text)
	if err != nil || !result.valid(text) || len(result.Tasks) != 1 || result.Tasks[0].Deadline != nil {
		t.Fatal(result, err)
	}
	result.Tasks[0].Source = "другая цитата"
	if result.valid(text) {
		t.Fatal("accepted fake quote")
	}
}
func TestAPI(t *testing.T) {
	calls := 0
	h := &handler{summarize: func(ctx context.Context, text string) (Report, error) {
		calls++
		if text == "slow" {
			return Report{}, context.DeadlineExceeded
		}
		if text == "bad" {
			return Report{}, nil
		}
		return Report{"Title", "Summary", []Task{}}, nil
	}}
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
func TestStatic(t *testing.T) {
	for _, path := range []string{"/", "/health"} {
		w := httptest.NewRecorder()
		routes().ServeHTTP(w, httptest.NewRequest("GET", path, nil))
		if w.Code != 200 {
			t.Fatal(path, w.Code)
		}
	}
}
