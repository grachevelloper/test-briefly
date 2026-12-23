package ai

import (
	"context"
	"net/http"
	"os"
	"strings"

	"test-briefly/internal/meeting"
)

type Summarize func(context.Context, string) (meeting.Report, error)

type provider struct {
	endpoint         string
	defaultModel     string
	structuredOutput bool
}

// Only configured hosts may receive credentials and transcripts.
var providers = map[string]provider{
	"apirf":    {endpoint: "https://apirf.ru/api/v1/chat/completions", defaultModel: "deepseek-flash"},
	"abhibots": {endpoint: "https://opus.abhibots.com/v1/chat/completions", defaultModel: "claude-sonnet-5-6"},
	"nvidia":   {endpoint: "https://integrate.api.nvidia.com/v1/chat/completions", defaultModel: "nvidia/nemotron-3.5-super-vl-120b-a12b"},
	"openai":   {endpoint: "https://api.openai.com/v1/chat/completions", defaultModel: "gpt-5.4", structuredOutput: true},
}

// FromEnv returns nil when the service has no usable configuration.
func FromEnv(client *http.Client) Summarize {
	name := strings.ToLower(strings.TrimSpace(os.Getenv("AI_PROVIDER")))
	if name == "" {
		name = "apirf"
	}
	selected, ok := providers[name]
	key := strings.TrimSpace(os.Getenv("AI_API_KEY"))
	if !ok || key == "" {
		return nil
	}
	model := strings.TrimSpace(os.Getenv("AI_MODEL"))
	if model == "" {
		model = selected.defaultModel
	}
	return func(ctx context.Context, text string) (meeting.Report, error) {
		payload, err := buildRequest(model, text, selected.structuredOutput)
		if err != nil {
			return meeting.Report{}, err
		}
		return chat(ctx, client, selected.endpoint, key, payload)
	}
}
