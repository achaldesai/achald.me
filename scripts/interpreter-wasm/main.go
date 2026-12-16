//go:build js && wasm

// WebAssembly entry point for https://github.com/achaldesai/GoInterpreter.
//
// This file does not build from this repo. scripts/build-interpreter-wasm.sh
// copies it into a clone of GoInterpreter, where the imports below resolve to
// the interpreter's own, unmodified packages.
//
// It defines two JavaScript globals:
//
//	monkeyEval(source) -> { ok, output, error, isNull }
//	monkeyReset()
//
// The environment persists between monkeyEval calls, as it does in the REPL.
// puts writes to stdout, which the host page captures by overriding fs.writeSync.
package main

import (
	"fmt"
	"runtime/debug"
	"strings"
	"syscall/js"

	"GoInterpreter/evaluator"
	"GoInterpreter/lexer"
	"GoInterpreter/object"
	"GoInterpreter/parser"
)

const (
	// Runaway recursion would otherwise grow the stack to 1 GB before failing.
	maxStackBytes = 64 << 20
	// Keeps a huge value from being copied into the page.
	maxOutputBytes = 10_000
)

var env = object.NewEnvironment()

func main() {
	debug.SetMaxStack(maxStackBytes)

	js.Global().Set("monkeyEval", js.FuncOf(func(_ js.Value, args []js.Value) any {
		return eval(args[0].String())
	}))
	js.Global().Set("monkeyReset", js.FuncOf(func(js.Value, []js.Value) any {
		env = object.NewEnvironment()
		return nil
	}))

	select {}
}

func eval(source string) (result map[string]any) {
	// The interpreter panics on input such as 1 / 0 or a call with too few
	// arguments. The REPL exits there; here it becomes an ordinary error.
	defer func() {
		if r := recover(); r != nil {
			if hostErr, ok := r.(js.Error); ok {
				// The host failed, not the program, so the runtime can't be trusted.
				panic(hostErr)
			}
			result = failure(fmt.Sprintf("panic: %v", r))
		}
	}()

	p := parser.New(lexer.New(source))
	program := p.ParseProgram()
	if errs := p.Errors(); len(errs) != 0 {
		return failure("parse error: " + strings.Join(errs, "\nparse error: "))
	}

	value := evaluator.Eval(program, env)
	if value == nil { // For example a let statement. The REPL prints nothing.
		return success("", false)
	}
	if value.Type() == object.ERROR_OBJ {
		return failure(value.Inspect())
	}
	return success(value.Inspect(), value.Type() == object.NULL_OBJ)
}

func success(output string, isNull bool) map[string]any {
	return map[string]any{"ok": true, "output": truncate(output), "error": "", "isNull": isNull}
}

func failure(message string) map[string]any {
	return map[string]any{"ok": false, "output": "", "error": truncate(message), "isNull": false}
}

func truncate(s string) string {
	if len(s) <= maxOutputBytes {
		return s
	}
	return strings.ToValidUTF8(s[:maxOutputBytes], "") + "\n... output truncated"
}
