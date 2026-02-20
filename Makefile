APP_NAME    := TodoList
APP_BUNDLE  := $(APP_NAME).app
BINARY_NAME := todo-list
BACKEND_DIR := backend
FRONTEND_DIR := frontend

.PHONY: build dev-backend clean install-autostart uninstall-autostart

## build: compile frontend + backend, then package TodoList.app
build:
	@echo "==> Building frontend…"
	cd $(FRONTEND_DIR) && npm install && npm run build
	@echo "==> Copying frontend output to backend/dist…"
	rm -rf $(BACKEND_DIR)/dist
	cp -r $(FRONTEND_DIR)/out $(BACKEND_DIR)/dist
	@echo "==> Building Go binary…"
	cd $(BACKEND_DIR) && go mod tidy && go build -o ../$(BINARY_NAME) .
	@echo "==> Packaging $(APP_BUNDLE)…"
	rm -rf "$(APP_BUNDLE)"
	mkdir -p "$(APP_BUNDLE)/Contents/MacOS"
	mkdir -p "$(APP_BUNDLE)/Contents/Resources"
	cp "$(BINARY_NAME)" "$(APP_BUNDLE)/Contents/MacOS/$(BINARY_NAME)"
	cp scripts/Info.plist "$(APP_BUNDLE)/Contents/Info.plist"
	@echo "==> Generating app icon…"
	@python3 scripts/make_icon.py /tmp/TodoList.iconset
	@iconutil -c icns /tmp/TodoList.iconset \
		-o "$(APP_BUNDLE)/Contents/Resources/AppIcon.icns" \
		&& echo "  icon built" || echo "  (iconutil failed – icon skipped)"
	@rm -rf /tmp/TodoList.iconset
	@echo ""
	@echo "Done!  $(APP_BUNDLE) is ready."
	@echo "  • Double-click to run"
	@echo "  • Or: open $(APP_BUNDLE)"
	@echo "  • Drag to /Applications to install system-wide"

## dev-backend: run the backend only (for frontend hot-reload dev)
dev-backend:
	cd $(BACKEND_DIR) && go run .

## clean: remove all build artefacts
clean:
	rm -f "$(BINARY_NAME)"
	rm -rf "$(APP_BUNDLE)"
	rm -rf $(FRONTEND_DIR)/out $(FRONTEND_DIR)/.next
	rm -rf $(BACKEND_DIR)/dist
	@mkdir -p $(BACKEND_DIR)/dist
	@printf '<!DOCTYPE html>\n<html><head><meta charset="UTF-8"/><title>TodoList</title></head>\n<body style="background:#111;color:#555;display:flex;align-items:center;justify-content:center;height:100vh;font-family:system-ui;font-size:13px;text-align:center;">\n<p>Run <code style="background:#222;padding:2px 6px;border-radius:4px">make build</code> first.</p></body></html>\n' \
		> $(BACKEND_DIR)/dist/index.html

## install-autostart: copy app to /Applications and add a login LaunchAgent
install-autostart: build
	@echo "==> Installing $(APP_BUNDLE) to /Applications…"
	cp -r "$(APP_BUNDLE)" /Applications/
	@bash scripts/setup-autostart.sh install \
		"/Applications/$(APP_BUNDLE)/Contents/MacOS/$(BINARY_NAME)"

## uninstall-autostart: remove the LaunchAgent (app stays installed)
uninstall-autostart:
	@bash scripts/setup-autostart.sh uninstall
