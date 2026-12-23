package meeting

import "testing"

func TestReportEvidence(t *testing.T) {
	const text = "Аня проверит форму."
	name, unknown, date := "Аня", "Иван", "в пятницу"
	for _, tc := range []struct {
		name               string
		assignee, deadline *string
		valid              bool
	}{
		{"no deadline", &name, nil, true},
		{"unassigned", nil, nil, true},
		{"invented name", &unknown, nil, false},
		{"invented deadline", &name, &date, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			task := Task{Title: "Проверить форму", Source: text, Assignee: tc.assignee, Deadline: tc.deadline}
			report := Report{Title: "Форма", Summary: text, Tasks: []Task{task}}
			if got := report.Valid(text); got != tc.valid {
				t.Fatalf("Valid() = %v, want %v", got, tc.valid)
			}
		})
	}
}
