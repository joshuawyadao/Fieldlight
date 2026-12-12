# Paths are overrideable for a separate SDK Manager installation.
SDK_HOME ?= ../../work/sdk
KEY ?= ../../work/local-dev.der
NODE ?= $(if $(NVM_BIN),$(NVM_BIN)/node,node)
COMPILER = JAVA_TOOL_OPTIONS="-Djava.awt.headless=true" "$(SDK_HOME)/bin/monkeyc" -f monkey.jungle -y "$(KEY)" -l 1 -w

.PHONY: check preview smoke solar47 solar51 test47 test51 simulator
check:
	"$(NODE)" --test tests/offline.test.mjs

preview:
	"$(NODE)" tools/preview.mjs

# Generic compiler checks only. These files must never be sideloaded.
smoke:
	mkdir -p build/generic
	$(COMPILER) -r -o build/generic/compile-only.prg
	$(COMPILER) -t -o build/generic/tests-only.prg

solar47 solar51:
	mkdir -p build/$(@:solar%=%)mm
	$(COMPILER) -d fenix8solar$(@:solar%=%)mm -r -o build/$(@:solar%=%)mm/FLight.prg

simulator:
	"$(SDK_HOME)/bin/connectiq"

test47 test51:
	mkdir -p build/tests
	$(COMPILER) -d fenix8solar$(@:test%=%)mm -t -o build/tests/Test$(@:test%=%).prg
	"$(SDK_HOME)/bin/monkeydo" build/tests/Test$(@:test%=%).prg fenix8solar$(@:test%=%)mm -t
