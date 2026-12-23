package main

import (
	"embed"
	"io/fs"
	"log/slog"
	"net/http"
	"os"
	"time"

	"test-briefly/internal/ai"
	"test-briefly/internal/httpapi"
)

//go:embed dist
var assets embed.FS

func routes() *http.ServeMux {
	mux := http.NewServeMux()
	mux.Handle("POST /api/summarize", httpapi.NewHandler(ai.FromEnv(http.DefaultClient)))
	files, _ := fs.Sub(assets, "dist")
	mux.Handle("GET /", http.FileServerFS(files))
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) { w.Write([]byte("ok")) })
	return mux
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	srv := http.Server{Addr: ":" + port, Handler: routes(), ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 75 * time.Second, IdleTimeout: 60 * time.Second}
	slog.Info("Briefly", "port", port)
	if err := srv.ListenAndServe(); err != nil {
		slog.Error("server stopped", "error", err)
		os.Exit(1)
	}
}
