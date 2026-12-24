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

func TestRestoreEvidence(t *testing.T) {
	const text = "🎯 Иван: Проверим сбой.\r\n\r\nАнна: Согласна. В пятницу обсудим план."
	name, deadline := "анна", "в пятницу"
	r := Report{Title: "План", Summary: "Проверка", Tasks: []Task{{Title: "Проверить", Source: "Иван: Проверим сбой. Анна: Согласна.", Assignee: &name, Deadline: &deadline}}}
	r.RestoreEvidence(text)
	if !r.Valid(text) || r.Tasks[0].Source != "Иван: Проверим сбой.\r\n\r\nАнна: Согласна." || name != "Анна" || deadline != "В пятницу" {
		t.Fatal("original evidence not restored")
	}
	r.Tasks[0].Source = "Иван: Проверим сбой. В пятницу обсудим план."
	r.RestoreEvidence(text)
	if r.Valid(text) {
		t.Fatal("accepted non-contiguous quote")
	}
	r.Tasks[0].Source = "Анна: Согласна."
	deadline = "в четверг"
	r.RestoreEvidence(text)
	if r.Valid(text) {
		t.Fatal("accepted invented deadline")
	}
}
