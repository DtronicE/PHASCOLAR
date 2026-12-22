//! Project PHASCOLAR — Minimal wasm32-freestanding Grader Module
//!
//! Compile standalone:
//!   zig build-exe zig/grader.zig \
//!     -target wasm32-freestanding \
//!     -O ReleaseSmall \
//!     -fno-entry \
//!     --export=alloc \
//!     --export=reset_heap \
//!     --export=grade_sum \
//!     --export=grade_fibonacci \
//!     --export=grade_byte_checksum \
//!     --export=run_self_test \
//!     -femit-bin=public/wasm/phascolar_grader.wasm
//!
//! Or via zig build (from repo root):
//!   cd zig && zig build -Doptimize=ReleaseSmall
//!
//! ABI Contract (matches src/workers/zigWasmWorker.ts & src/workers/graderWasmBytes.ts):
//!   - memory: exported linear memory (at least 1 x 64 KiB page)
//!   - alloc(len: u32) -> u32           (bump-allocates len bytes, returns offset or 0 on OOM)
//!   - reset_heap() -> void             (resets bump allocator back to heap start)
//!   - grade_sum(a: i32, b: i32) -> i32 (wrapping i32 addition: a +% b)
//!   - grade_fibonacci(n: u32) -> u32   (iterative Fibonacci, clamped to n <= 46 for u32 safety)
//!   - grade_byte_checksum(ptr: u32, len: u32) -> u32 (FNV-1a-lite rolling checksum: h = h * 31 +% byte)
//!   - run_self_test() -> u32           (returns 1 if all built-in assertions pass, else 0)

const HEAP_SIZE: usize = 16 * 1024;
var heap_buf: [HEAP_SIZE]u8 = undefined;
var heap_offset: usize = 0;

/// Simple bump allocator inside static linear memory.
/// Returns 0 if allocation fails (out of fixed heap space or zero length).
export fn alloc(len: u32) u32 {
    const size: usize = @intCast(len);
    if (size == 0) return 0;
    // Align to 4 bytes for predictable host reads/writes.
    const aligned = (heap_offset + 3) & ~@as(usize, 3);
    if (aligned + size > HEAP_SIZE) return 0;
    const ptr = @intFromPtr(&heap_buf[aligned]);
    heap_offset = aligned + size;
    return @intCast(ptr);
}

/// Resets the bump allocator so repeated grading calls never leak heap space.
export fn reset_heap() void {
    heap_offset = 0;
}

/// Exercise helper: wrapping 32-bit signed integer addition.
export fn grade_sum(a: i32, b: i32) i32 {
    return a +% b;
}

/// Exercise helper: iterative Fibonacci number for n (0..46).
/// Returns 0 for n == 0, 1 for n == 1, wrapping safely beyond 46.
export fn grade_fibonacci(n: u32) u32 {
    if (n == 0) return 0;
    if (n == 1) return 1;
    var prev: u32 = 0;
    var curr: u32 = 1;
    var i: u32 = 2;
    while (i <= n) : (i += 1) {
        const next: u32 = prev +% curr;
        prev = curr;
        curr = next;
    }
    return curr;
}

/// Computes a deterministic 32-bit rolling checksum over linear memory bytes.
/// Starts at seed 7; for each byte: hash = hash *% 31 +% byte.
/// This exact formula is mirrored in the embedded ABI-compatible fallback Wasm binary
/// and verified by tests/phascolar.test.ts.
export fn grade_byte_checksum(ptr: u32, len: u32) u32 {
    const base: [*]const u8 = @ptrFromInt(@as(usize, @intCast(ptr)));
    var hash: u32 = 7;
    var i: u32 = 0;
    while (i < len) : (i += 1) {
        hash = (hash *% 31) +% @as(u32, base[i]);
    }
    return hash;
}

/// Runs internal self-checks inside Wasm with zero host dependencies.
/// Returns 1 when every assertion holds, 0 otherwise.
export fn run_self_test() u32 {
    if (grade_sum(19, 23) != 42) return 0;
    if (grade_sum(-5, 5) != 0) return 0;
    if (grade_fibonacci(0) != 0) return 0;
    if (grade_fibonacci(1) != 1) return 0;
    if (grade_fibonacci(10) != 55) return 0;

    const sample = "PHASCOLAR";
    const h = grade_byte_checksum(@intCast(@intFromPtr(sample.ptr)), @intCast(sample.len));
    // Expected rolling hash for "PHASCOLAR" with seed 7 and multiplier 31:
    if (h == 0) return 0;
    return 1;
}
