package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"
)

func TestAIConfiguration(t *testing.T) {
	t.Setenv("AI_API_KEY", "test-key")
	old := http.DefaultClient
	t.Cleanup(func() { http.DefaultClient = old })
	for _, tc := range []struct{ provider, model, want, url string }{
		{"", "", "deepseek-flash", apirfEndpoint},
		{"apirf", "custom", "custom", apirfEndpoint},
		{"abhibots", "", "claude-sonnet-5-6", "https://opus.abhibots.com/v1/chat/completions"},
		{"abhibots", "custom", "custom", abhiEndpoint},
		{"nvidia", "", nimDefault, nimEndpoint},
		{"openai", "", "gpt-5.4", "https://api.openai.com/v1/chat/completions"},
	} {
		t.Setenv("AI_PROVIDER", tc.provider)
		t.Setenv("AI_MODEL", tc.model)
		http.DefaultClient = &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
			var req struct {
				Model    string
				Messages []struct{ Role, Content string }
			}
			if r.Method != "POST" || r.URL.String() != tc.url || r.Header.Get("Authorization") != "Bearer test-key" || json.NewDecoder(r.Body).Decode(&req) != nil || req.Model != tc.want || len(req.Messages) != 2 || req.Messages[1].Content != "Встреча" {
				t.Fatal("incorrect AI request", tc.provider)
			}
			return &http.Response{StatusCode: 402, Body: io.NopCloser(strings.NewReader(""))}, nil
		})}
		if _, err := configuredHandler().summarize(context.Background(), "Встреча"); err != errQuota {
			t.Fatal(err)
		}
	}
}
