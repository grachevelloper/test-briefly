package meeting

import (
	"strings"
)

type Task struct {
	Title    string  `json:"title"`
	Assignee *string `json:"assignee"`
	Deadline *string `json:"deadline"`
	Source   string  `json:"source"`
}

type Report struct {
	Title   string `json:"title"`
	Summary string `json:"summary"`
	Tasks   []Task `json:"tasks"`
}

func (r Report) Valid(text string) bool {
	if strings.TrimSpace(r.Title) == "" || strings.TrimSpace(r.Summary) == "" || r.Tasks == nil {
		return false
	}
	for _, t := range r.Tasks {
		if strings.TrimSpace(t.Title) == "" || strings.TrimSpace(t.Source) == "" || !strings.Contains(text, t.Source) {
			return false
		}
		for _, v := range []*string{t.Assignee, t.Deadline} {
			if v != nil && (strings.TrimSpace(*v) == "" || !strings.Contains(text, *v)) {
				return false
			}
		}
	}
	return true
}
