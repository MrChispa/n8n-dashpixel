#!/bin/sh
# Rebuilds the Blood WASM lab module. Requires `blood` 0.0.26+ and `wasm-ld` on PATH.
set -eu
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
export PATH="$HOME/.blood/bin:$HOME/.local/bin:$PATH"
cd "$ROOT/lab/blood"
blood check
blood build --target wasm32-unknown-unknown --emit cdylib --release --opt 1 -o "$ROOT/public/lab/blood-poc.wasm"
echo "Built $ROOT/public/lab/blood-poc.wasm"
