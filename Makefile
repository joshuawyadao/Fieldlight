# Keep machine-specific SDK and signing key paths in ignored local.mk.
SDK_HOME ?=
KEY ?=
NODE ?= $(if $(NVM_BIN),$(NVM_BIN)/node,node)
-include local.mk

COMPILER = JAVA_TOOL_OPTIONS="-Djava.awt.headless=true" "$(SDK_HOME)/bin/monkeyc" -f monkey.jungle -y "$(KEY)" -l 1 -w

.PHONY: check preview smoke ready solar47 solar51 test47 test51 run47 run51 simulator check-sdk check-key check-runner
check: check-node
	"$(NODE)" --test tests/offline.test.mjs tests/ready.test.mjs tests/simulator.test.mjs

preview: check-node
	"$(NODE)" tools/preview.mjs

.PHONY: check-node
check-node:
	@"$(NODE)" tools/check-node.mjs

check-sdk:
	@if [ -z "$(SDK_HOME)" ] || [ ! -x "$(SDK_HOME)/bin/monkeyc" ]; then \
		echo "Connect IQ SDK missing. Set SDK_HOME to the SDK directory in ignored local.mk or pass SDK_HOME=... to make." >&2; \
		exit 1; \
	fi

check-key: check-sdk
	@if [ -z "$(KEY)" ] || [ ! -f "$(KEY)" ]; then \
		echo "Developer signing key missing. Set KEY to a local .der file in ignored local.mk or pass KEY=... to make." >&2; \
		exit 1; \
	fi

check-runner: check-sdk
	@if [ ! -x "$(SDK_HOME)/bin/monkeydo" ]; then \
		echo "Garmin simulator runner missing from SDK_HOME/bin/monkeydo." >&2; \
		exit 1; \
	fi

.PHONY: benchmark verify
benchmark: check-node
	"$(NODE)" --test tests/benchmark.test.mjs

# Keep the two test summaries expected by the pre-push verifier.
verify: check preview
	@test -s build/Fieldlight.html
	@grep -Fq 'function FieldlightApp(' build/Fieldlight.html
	@grep -Fq 'function FieldGuide(' build/Fieldlight.html
	"$(NODE)" --test tests/benchmark.test.mjs tests/guides.test.mjs tests/preview.test.mjs
	"$(NODE)" tools/check-guides.mjs

# Generic compiler checks only. These files must never be sideloaded.
smoke: check-key
	mkdir -p build/generic
	$(COMPILER) -r -o build/generic/compile-only.prg
	$(COMPILER) -t -o build/generic/tests-only.prg

# Check the source and preview before attempting either installed Solar profile.
ready:
	@sh tools/release.sh retire 47 51
	$(MAKE) check
	$(MAKE) preview
	$(MAKE) smoke
	@echo "Offline checks, preview and generic Garmin compilation passed."
	"$(NODE)" tools/ready.mjs "$(MAKE)"

solar47 solar51:
	@sh tools/release.sh retire $(@:solar%=%)
	@$(MAKE) check-key
	@sh tools/release.sh build $(@:solar%=%) env $(COMPILER)

simulator: check-sdk
	"$(SDK_HOME)/bin/connectiq"

# Load the interactive app into an already-running simulator, separate from tests.
run47 run51: check-key check-runner
	mkdir -p build/simulator
	$(COMPILER) -d fenix8solar$(@:run%=%)mm -o build/simulator/Demo$(@:run%=%).prg
	"$(SDK_HOME)/bin/monkeydo" build/simulator/Demo$(@:run%=%).prg fenix8solar$(@:run%=%)mm

.PHONY: compile-test47 compile-test51
compile-test47 compile-test51: check-key
	mkdir -p build/tests
	$(COMPILER) -d fenix8solar$(@:compile-test%=%)mm -t -o build/tests/Test$(@:compile-test%=%).prg

test47: compile-test47
test51: compile-test51
test47 test51: check-runner check-node
	"$(NODE)" tools/simulator-tests.mjs "$(SDK_HOME)/bin/monkeydo" build/tests/Test$(@:test%=%).prg fenix8solar$(@:test%=%)mm
