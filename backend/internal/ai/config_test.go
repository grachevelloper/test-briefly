package ai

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
	for _, tc := range []struct{ provider, model, want, url string }{
		{"", "", "deepseek-flash", "https://apirf.ru/api/v1/chat/completions"},
		{"apirf", "custom", "custom", "https://apirf.ru/api/v1/chat/completions"},
		{"abhibots", "", "claude-sonnet-5-6", "https://opus.abhibots.com/v1/chat/completions"},
		{"abhibots", "custom", "custom", "https://opus.abhibots.com/v1/chat/completions"},
		{"nvidia", "", "nvidia/nemotron-3.5-super-vl-120b-a12b", "https://integrate.api.nvidia.com/v1/chat/completions"},
		{"openai", "", "gpt-5.4", "https://api.openai.com/v1/chat/completions"},
	} {
		t.Setenv("AI_PROVIDER", tc.provider)
		t.Setenv("AI_MODEL", tc.model)
		client := &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
			var req struct {
				Model    string
				Messages []struct{ Role, Content string }
			}
			if r.Method != "POST" || r.URL.String() != tc.url || r.Header.Get("Authorization") != "Bearer test-key" || json.NewDecoder(r.Body).Decode(&req) != nil || req.Model != tc.want || len(req.Messages) != 2 || req.Messages[1].Content != "Встреча" {
				t.Fatal("incorrect AI request", tc.provider)
			}
			return &http.Response{StatusCode: 402, Body: io.NopCloser(strings.NewReader(""))}, nil
		})}
		if _, err := FromEnv(client)(context.Background(), "Встреча"); err != ErrQuota {
			t.Fatal(err)
		}
	}
}

func TestProviderIsolation(t *testing.T) {
	t.Setenv("AI_API_KEY", "  ")
	for _, provider := range []string{"", "nvidia", "apirf", "openai", "abhibots"} {
		t.Setenv("AI_PROVIDER", provider)
		if FromEnv(http.DefaultClient) != nil {
			t.Fatal("missing key accepted", provider)
		}
	}
	t.Setenv("AI_API_KEY", "test")
	t.Setenv("AI_PROVIDER", "invalid")
	if FromEnv(http.DefaultClient) != nil {
		t.Fatal("unexpected fallback")
	}
}
