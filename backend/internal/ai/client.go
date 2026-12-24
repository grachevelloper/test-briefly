package ai

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strings"

	"test-briefly/internal/meeting"
)

var ErrQuota = errors.New("provider payment required")
var ErrLimited = errors.New("provider rate limit")
var ErrCredentials = errors.New("provider credentials rejected")

func chat(ctx context.Context, client *http.Client, endpoint, key string, payload []byte) (meeting.Report, error) {
	var result meeting.Report
	req, err := http.NewRequestWithContext(ctx, "POST", endpoint, bytes.NewReader(payload))
	if err != nil {
		return result, err
	}
	req.Header.Set("Authorization", "Bearer "+key)
	req.Header.Set("Content-Type", "application/json")
	resp, err := client.Do(req)
	if err != nil {
		slog.Warn("AI request failed", "reason", "transport")
		return result, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		slog.Warn("AI request failed", "status", resp.StatusCode)
	}
	switch resp.StatusCode {
	case 401, 403:
		return result, ErrCredentials
	case 402:
		return result, ErrQuota
	case 429:
		return result, ErrLimited
	case 200:
	default:
		return result, errors.New("provider unavailable")
	}
	var envelope struct {
		Choices []struct {
			Finish  string `json:"finish_reason"`
			Message struct{ Content string }
		}
	}
	if json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&envelope) != nil || len(envelope.Choices) == 0 || envelope.Choices[0].Finish != "stop" {
		slog.Warn("AI response rejected", "reason", "incomplete response")
		return result, errors.New("incomplete response")
	}
	report, err := decodeReport(envelope.Choices[0].Message.Content)
	if err != nil {
		slog.Warn("AI response rejected", "reason", "invalid report format")
	}
	return report, err
}

// Some providers prepend commentary even when asked for JSON only.
// Unwrap one complete block, rejecting multiple candidate objects.
func reportContent(content string) string {
	content = strings.TrimSpace(content)
	if strings.HasPrefix(content, "{") {
		return content
	}
	before, block, fenced := strings.Cut(content, "```")
	if !fenced {
		if i := strings.IndexByte(content, '{'); i >= 0 {
			return content[i:]
		}
		return content
	}
	body, after, closed := strings.Cut(block, "```")
	if !closed || strings.Contains(before, "{") || strings.Contains(after, "{") || strings.Contains(after, "```") {
		return content
	}
	if len(body) >= 4 && strings.EqualFold(body[:4], "json") {
		body = body[4:]
	}
	return strings.TrimSpace(body)
}

// Distinguish an explicit null from a missing field even without constrained decoding.
func decodeReport(content string) (meeting.Report, error) {
	var wire struct {
		Title   string
		Summary string
		Tasks   []struct {
			Title    string
			Source   string
			Assignee json.RawMessage
			Deadline json.RawMessage
		}
	}
	dec := json.NewDecoder(strings.NewReader(reportContent(content)))
	dec.DisallowUnknownFields()
	if dec.Decode(&wire) != nil || dec.Decode(&struct{}{}) != io.EOF || wire.Tasks == nil {
		return meeting.Report{}, errors.New("invalid report")
	}
	result := meeting.Report{Title: wire.Title, Summary: wire.Summary, Tasks: make([]meeting.Task, 0, len(wire.Tasks))}
	for _, raw := range wire.Tasks {
		task := meeting.Task{Title: raw.Title, Source: raw.Source}
		if json.Unmarshal(raw.Assignee, &task.Assignee) != nil || json.Unmarshal(raw.Deadline, &task.Deadline) != nil {
			return meeting.Report{}, errors.New("invalid task metadata")
		}
		result.Tasks = append(result.Tasks, task)
	}
	return result, nil
}
