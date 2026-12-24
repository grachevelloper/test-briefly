package ai

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"
)

type transport func(*http.Request) (*http.Response, error)

func (t transport) RoundTrip(r *http.Request) (*http.Response, error) { return t(r) }

func TestStructuredResponseEvidence(t *testing.T) {
	text := "Релиз в пятницу. Аня подготовит макет."
	client := &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
		var payload struct {
			Format   struct{ Type string } `json:"response_format"`
			Messages []struct{ Content string }
		}
		if r.Header.Get("Authorization") != "Bearer test" || json.NewDecoder(r.Body).Decode(&payload) != nil || payload.Format.Type != "json_schema" || len(payload.Messages) != 2 || payload.Messages[1].Content != text {
			t.Fatal("request")
		}
		body := `{"choices":[{"finish_reason":"stop","message":{"content":"{\\"title\\":\\"Релиз\\",\\"summary\\":\\"Релиз в пятницу\\",\\"tasks\\":[{\\"title\\":\\"Подготовить макет\\",\\"assignee\\":\\"Аня\\",\\"deadline\\":null,\\"source\\":\\"Аня подготовит макет\\"}]}"}}]}`
		return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(strings.ReplaceAll(body, `\\`, `\`)))}, nil
	})}
	payload, err := buildRequest("model", text, true)
	if err != nil {
		t.Fatal(err)
	}
	result, err := chat(context.Background(), client, "https://example.test/chat", "test", payload)
	if err != nil || !result.Valid(text) || len(result.Tasks) != 1 || result.Tasks[0].Deadline != nil {
		t.Fatal(result, err)
	}
	result.Tasks[0].Source = "другая цитата"
	if result.Valid(text) {
		t.Fatal("accepted fake quote")
	}
}

func TestPromptResponseStatus(t *testing.T) {
	for _, status := range []int{200, 401, 403, 429, 500} {
		client := &http.Client{Transport: transport(func(r *http.Request) (*http.Response, error) {
			var req struct {
				Model    string
				Messages []struct{ Role, Content string }
				Max      int `json:"max_tokens"`
				Stream   bool
			}
			if r.URL.String() != "https://example.test/chat" || r.Header.Get("Authorization") != "Bearer test-key" || json.NewDecoder(r.Body).Decode(&req) != nil || req.Model != "test-model" || req.Stream || req.Max == 0 || len(req.Messages) != 2 || req.Messages[0].Role != "system" || req.Messages[1].Content != "Встреча" {
				t.Fatal("invalid prompt request")
			}
			body := `{"choices":[{"finish_reason":"stop","message":{"content":"{\"title\":\"Тема\",\"summary\":\"Итог\",\"tasks\":[]}"}}]}`
			return &http.Response{StatusCode: status, Body: io.NopCloser(strings.NewReader(body))}, nil
		})}
		payload, err := buildRequest("test-model", "Встреча", false)
		if err != nil {
			t.Fatal(err)
		}
		result, err := chat(context.Background(), client, "https://example.test/chat", "test-key", payload)
		switch status {
		case 200:
			if err != nil || !result.Valid("Встреча") {
				t.Fatal(result, err)
			}
		case 401, 403:
			if !errors.Is(err, ErrCredentials) {
				t.Fatal(status, err)
			}
		case 429:
			if !errors.Is(err, ErrLimited) {
				t.Fatal(status, err)
			}
		default:
			if err == nil {
				t.Fatal("expected failure")
			}
		}
	}
}

func TestMissingFields(t *testing.T) {
	if _, err := decodeReport(`{"title":"Встреча","summary":"Итог","tasks":[{"source":"Аня","title":"Проверить"}]}`); err == nil {
		t.Fatal("missing nullable fields accepted")
	}
}

func TestWrappedReport(t *testing.T) {
	const report = `{"title":"Встреча","summary":"Обсудили релиз","tasks":[{"title":"Проверить форму","source":"Аня проверит форму","assignee":"Аня","deadline":null}]}`
	fence := "```json\n" + report + "\n```"
	for _, content := range []string{
		report,
		fence,
		"Here is the JSON output:\n\n" + fence,
		"Итог:\n" + report,
		"Ответ:\n```JSON\r\n" + report + "\r\n```\nГотово.",
	} {
		got, err := decodeReport(content)
		if err != nil || !got.Valid("Аня проверит форму") || got.Valid("Аня проверит сайт") {
			t.Errorf("unexpected report for %q: %v", content, err)
		}
	}
	for _, content := range []string{
		"plain text",
		report + report,
		fence + "\n" + fence,
		"text\n```json\n" + report,
		"Оценка:\n" + report + " trailing",
		report + "\n" + fence,
		"Ответ:\n```json\n{}\n```",
	} {
		if _, err := decodeReport(content); err == nil {
			t.Errorf("accepted ambiguous or invalid report %q", content)
		}
	}
}
