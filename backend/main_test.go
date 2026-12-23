package main

import (
	"net/http/httptest"
	"testing"
)

func TestStatic(t *testing.T) {
	for _, path := range []string{"/", "/health"} {
		w := httptest.NewRecorder()
		routes().ServeHTTP(w, httptest.NewRequest("GET", path, nil))
		if w.Code != 200 {
			t.Fatal(path, w.Code)
		}
	}
}
