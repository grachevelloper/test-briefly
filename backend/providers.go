package main

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"strings"
)

const apirfEndpoint = "https://apirf.ru/api/v1/chat/completions"
const apirfDefault = "deepseek-flash"

// Never fall back to another provider: transcripts and keys must stay on the selected route.
func configuredHandler() *handler {
	switch strings.ToLower(strings.TrimSpace(os.Getenv("LLM_PROVIDER"))) {
	case "openai":
		return newHandler(os.Getenv("OPENAI_API_KEY"), os.Getenv("OPENAI_MODEL"))
	case "", "apirf":
		return promptHandler("APIRF", apirfEndpoint, apirfDefault)
	case "nvidia":
		return promptHandler("NVIDIA", nimEndpoint, nimDefault)
	default:
		return &handler{}
	}
}

func promptHandler(provider, endpoint, defaultModel string) *handler {
	key := strings.TrimSpace(os.Getenv(provider + "_API_KEY"))
	if key == "" {
		return &handler{}
	}
	model := strings.TrimSpace(os.Getenv(provider + "_MODEL"))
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
				{"role": "system", "content": prompt + "\nВерни только JSON без Markdown, рассуждений и комментариев. Все поля обязательны. Схема JSON:\n" + schema},
				{"role": "user", "content": text},
			},
		})
		if err != nil {
			return Report{}, err
		}
		return chat(ctx, client, endpoint, key, payload)
	}
}
