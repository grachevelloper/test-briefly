package main

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"strings"
)

const abhiEndpoint = "https://opus.abhibots.com/v1/chat/completions"
const abhiDefault = "claude-sonnet-5-6"
const apirfEndpoint = "https://apirf.ru/api/v1/chat/completions"
const apirfDefault = "deepseek-flash"

// Never fall back to another provider: transcripts and keys must stay on the selected route.
func configuredHandler() *handler {
	provider := strings.ToLower(strings.TrimSpace(os.Getenv("AI_PROVIDER")))
	key := strings.TrimSpace(os.Getenv("AI_API_KEY"))
	model := strings.TrimSpace(os.Getenv("AI_MODEL"))
	if key == "" {
		return &handler{}
	}
	switch provider {
	case "abhibots":
		return promptHandler(abhiEndpoint, key, model, abhiDefault)
	case "openai":
		return newHandler(key, model)
	case "", "apirf":
		return promptHandler(apirfEndpoint, key, model, apirfDefault)
	case "nvidia":
		return promptHandler(nimEndpoint, key, model, nimDefault)
	default:
		return &handler{}
	}
}

func promptHandler(endpoint, key, model, defaultModel string) *handler {
	if model == "" {
		model = defaultModel
	}
	return &handler{summarize: promptChat(http.DefaultClient, endpoint, key, model)}
}

func promptChat(client *http.Client, endpoint, key, model string) service {
	return func(ctx context.Context, text string) (Report, error) {
		// Supply the contract in the system prompt and validate the response locally.
		payload, err := json.Marshal(map[string]any{
			"model": model, "max_tokens": 8192, "stream": false,
			"messages": []map[string]string{
				{"role": "system", "content": prompt + "\nВерни только JSON без Markdown, рассуждений и комментариев. Все поля обязательны. Общие решения оставь в summary. В tasks включай только конкретные поручения. Срок цитируй без изменения падежа, например «в пятницу», а не «пятница». Схема JSON:\n" + schema},
				{"role": "user", "content": text},
			},
		})
		if err != nil {
			return Report{}, err
		}
		return chat(ctx, client, endpoint, key, payload)
	}
}
