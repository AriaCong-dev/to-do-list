package main

import (
	"embed"
	"fmt"
	"io/fs"
	"log"
	"net"
	"net/http"

	"github.com/webview/webview_go"
)

//go:embed all:dist
var distFS embed.FS

const (
	addr   = "127.0.0.1:47833"
	title  = "To-Do List"
	width  = 440
	height = 640
)

func main() {
	store, err := NewStore()
	if err != nil {
		log.Fatalf("Failed to initialize store: %v", err)
	}

	mux := http.NewServeMux()
	registerHandlers(mux, store)

	distSub, err := fs.Sub(distFS, "dist")
	if err != nil {
		log.Fatalf("Failed to access embedded dist: %v", err)
	}
	fileServer := http.FileServer(http.FS(distSub))
	mux.Handle("/", fileServer)

	ln, err := net.Listen("tcp", addr)
	if err != nil {
		log.Fatalf("Failed to bind %s: %v", addr, err)
	}
	go func() {
		if err := http.Serve(ln, corsMiddleware(mux)); err != nil {
			log.Printf("HTTP server error: %v", err)
		}
	}()

	w := webview.New(false)
	defer w.Destroy()
	w.SetTitle(title)
	w.SetSize(width, height, webview.HintNone)
	w.Navigate(fmt.Sprintf("http://%s/", addr))
	w.Run()
}
