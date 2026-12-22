package main

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"strings"
)

const nimEndpoint = "https://integrate.api.nvidia.com/v1/chat/completions"
const nimDefault = "nvidia/nemotron-3.5-super-vl-120b-a12b"

// Never fall back to another provider: transcripts and keys must stay on the selected route.
func configuredHandler() *handler {
	switch strings.ToLower(strings.TrimSpace(os.Getenv("LLM_PROVIDER"))) {
	case "openai":
		return newHandler(os.Getenv("OPENAI_API_KEY"), os.Getenv("OPENAI_MODEL"))
	case "", "nvidia":
		key := strings.TrimSpace(os.Getenv("NVIDIA_API_KEY"))
		if key == "" {
			return &handler{}
		}
		model := strings.TrimSpace(os.Getenv("NVIDIA_MODEL"))
		if model == "" {
			model = nimDefault
		}
		return &handler{summarize: nvidia(http.DefaultClient, key, model)}
	default:
		return &handler{}
	}
}
func nvidia(client *http.Client, key, model string) service {
	return func(ctx context.Context, text string) (Report, error) {
		// Hosted NIM models differ in support for strict response_format.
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
		return chat(ctx, client, nimEndpoint, key, payload)
	}
}
