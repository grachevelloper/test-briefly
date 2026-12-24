package meeting

import (
	"strings"
	"unicode"
)

// RestoreEvidence puts the original spelling and whitespace back into model
// excerpts. Valid still checks every field against the unmodified transcript.
func (r Report) RestoreEvidence(text string) {
	var transcript string
	var offsets []int
	restore := func(value *string) {
		if value == nil || strings.Contains(text, *value) {
			return
		}
		if offsets == nil {
			transcript, offsets = normalize(text)
		}
		quote, _ := normalize(strings.TrimSpace(*value))
		if quote == "" {
			return
		}
		if start := strings.Index(transcript, quote); start >= 0 {
			*value = text[offsets[start]:offsets[start+len(quote)]]
		}
	}
	for i := range r.Tasks {
		task := &r.Tasks[i]
		restore(&task.Source)
		restore(task.Assignee)
		restore(task.Deadline)
	}
}

// Map each normalized byte back to its starting byte in the original UTF-8 text.
func normalize(s string) (string, []int) {
	var out strings.Builder
	offsets := make([]int, 0, len(s)+1)
	space := false
	for i, c := range s {
		if unicode.IsSpace(c) {
			if space {
				continue
			}
			c = ' '
		}
		space = c == ' '
		out.WriteRune(unicode.ToLower(c))
		for len(offsets) < out.Len() {
			offsets = append(offsets, i)
		}
	}
	return out.String(), append(offsets, len(s))
}
