# Portfolio Build Makefile

# Variables
TS_CONFIG = ./tsconfig.json
WEB_DIR = ./web
HELPERS_DIR = ./helpers

# Default target
.PHONY: all
all: build-full

TSC = ./node_modules/.bin/tsc

# TypeScript compilation
.PHONY: typescript
typescript:
	@echo "Compiling TypeScript..."
	$(TSC) --project $(TS_CONFIG)

# Build without TypeScript compilation
.PHONY: gen
gen: 
	@echo "Generating index, adding analytics, and creating sitemap."
	node $(HELPERS_DIR)/gen.js

# Build without TypeScript compilation
.PHONY: build
build: notes gen

# Build with TypeScript compilation
.PHONY: build-full
build-full: typescript build

# Watch mode using TypeScript's built-in watch
.PHONY: watch
watch:
	@echo "Starting TypeScript watch mode..."
	$(TSC) --project $(TS_CONFIG) --watch --onSuccess "make build"

# Development mode (build with TypeScript and watch)
.PHONY: dev
dev: build-full
	@echo "Starting development mode..."
	@while true; do \
		make build-full; \
		sleep 2; \
	done

# Generate the notes pages from content/
.PHONY: notes
notes:
	node $(HELPERS_DIR)/notes_gen.js

# Run the tests (they load the compiled pages from build/)
.PHONY: test
test: typescript
	node --test src/components/SiteFooter.test.js helpers/gen.test.js .github/tests/deploy.test.js web/tests/styles.test.js

manifest: 
	node helpers/manifest.js

deploy: manifest 
	node helpers/upload.js
# Help target
.PHONY: help
help:
	@echo "Available targets:"
	@echo "  all                    - Build everything with TypeScript (default)"
	@echo "  build                  - Build without TypeScript compilation"
	@echo "  build-full             - Build with TypeScript compilation"
	@echo "  typescript             - Compile TypeScript only"
	@echo "  index                  - Generate index only"
	@echo "  notes                  - Generate the notes pages from content/"
	@echo "  test                   - Compile TypeScript and run the tests"
	@echo "  watch                  - TypeScript watch mode"
	@echo "  dev                    - Development mode (build with TypeScript + watch)"
	@echo "  help                   - Show this help message" 