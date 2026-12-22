package main

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"strings"
	"testing"
)

func TestAPIrfConfiguration(t *testing.T) {
	t.Setenv("APIRF_API_KEY", "tok_test")
	t.Setenv("NVIDIA_API_KEY", "unused")
	t.Setenv("OPENAI_API_KEY", "unused")
	old := http.DefaultClient
	t.Cleanup(func() { http.DefaultClient = old })
	for _, tc := range []struct{ provider, model, want string }{
		{"", "", "deepseek-flash"}, {"apirf", "custom", "custom"},
	} {
		t.Setenv("LLM_PROVIDER", tc.provider)
		t.Setenv("APIRF_MODEL", tc.model)
		http.DefaultClient = &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
			var req struct {
				Model    string
				Messages []struct{ Role, Content string }
			}
			if r.Method != "POST" || r.URL.String() != "https://apirf.ru/api/v1/chat/completions" || r.Header.Get("Authorization") != "Bearer tok_test" || json.NewDecoder(r.Body).Decode(&req) != nil || req.Model != tc.want || len(req.Messages) != 2 || req.Messages[1].Content != "Встреча" {
				t.Fatal("incorrect APIrf request")
			}
			return &http.Response{StatusCode: 402, Body: io.NopCloser(strings.NewReader(""))}, nil
		})}
		if _, err := configuredHandler().summarize(context.Background(), "Встреча"); err != errQuota {
			t.Fatal(err)
		}
	}
}
