package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"
)

func TestNIM(t *testing.T) {
	for _, status := range []int{200, 401, 403, 429, 500} {
		client := &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
			var req struct {
				Model    string
				Messages []struct{ Role, Content string }
				Max      int `json:"max_tokens"`
				Stream   bool
			}
			if r.URL.String() != nimEndpoint || r.Header.Get("Authorization") != "Bearer nvidia-test" || json.NewDecoder(r.Body).Decode(&req) != nil || req.Model != nimDefault || req.Stream || req.Max == 0 || len(req.Messages) != 2 || req.Messages[0].Role != "system" || req.Messages[1].Content != "Встреча" {
				t.Fatal("invalid NIM request")
			}
			body := `{"choices":[{"finish_reason":"stop","message":{"content":"{\"title\":\"Тема\",\"summary\":\"Итог\",\"tasks\":[]}"}}]}`
			return &http.Response{StatusCode: status, Body: io.NopCloser(strings.NewReader(body))}, nil
		})}
		result, err := promptChat(client, nimEndpoint, "nvidia-test", nimDefault)(context.Background(), "Встреча")
		switch status {
		case 200:
			if err != nil || !result.valid("Встреча") {
				t.Fatal(result, err)
			}
		case 401, 403:
			if !errors.Is(err, errCredentials) {
				t.Fatal(status, err)
			}
		case 429:
			if !errors.Is(err, errLimited) {
				t.Fatal(status, err)
			}
		default:
			if err == nil {
				t.Fatal("expected failure")
			}
		}
	}
}
func TestProviderIsolation(t *testing.T) {
	t.Setenv("AI_API_KEY", "  ")
	for _, provider := range []string{"", "nvidia", "apirf", "openai", "abhibots"} {
		t.Setenv("AI_PROVIDER", provider)
		if configuredHandler().summarize != nil {
			t.Fatal("missing key accepted", provider)
		}
	}
	t.Setenv("AI_API_KEY", "test")
	t.Setenv("AI_PROVIDER", "invalid")
	if configuredHandler().summarize != nil {
		t.Fatal("unexpected fallback")
	}
}
func TestMissingFields(t *testing.T) {
	if _, err := decodeReport(`{"title":"Встреча","summary":"Итог","tasks":[{"source":"Аня","title":"Проверить"}]}`); err == nil {
		t.Fatal("missing nullable fields accepted")
	}
}
