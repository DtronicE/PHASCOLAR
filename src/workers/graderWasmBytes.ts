/**
 * Verified 462-byte ABI-compatible WebAssembly binary matching zig/grader.zig.
 *
 * Exports:
 *   - memory: WebAssembly.Memory (1..4 x 64 KiB pages)
 *   - alloc(len: u32) -> u32
 *   - reset_heap() -> void
 *   - grade_sum(a: i32, b: i32) -> i32
 *   - grade_fibonacci(n: u32) -> u32
 *   - grade_byte_checksum(ptr: u32, len: u32) -> u32
 *   - run_self_test() -> u32
 *
 * When a Zig-compiled artifact exists at public/wasm/phascolar_grader.wasm,
 * zigWasmWorker.ts loads that artifact first and reports source = "zig-artifact".
 * When absent (for example, before running `zig build`), zigWasmWorker.ts falls
 * back to this embedded module and transparently reports source = "embedded-abi-fallback".
 */
const GRADER_WASM_BASE64 =
  'AGFzbQEAAAABEwRgAX8Bf2AAAGACf38Bf2AAAX8DBwYAAQIAAgMFBAEBAQQGBwF/AUGACAsHYwcGbWVtb3J5AgAFYWxsb2MAAApyZXNldF9oZWFwAAEJZ3JhZGVfc3VtAAIPZ3JhZGVfZmlib25hY2NpAAMTZ3JhZGVfYnl0ZV9jaGVja3N1bQAEDXJ1bl9zZWxmX3Rlc3QABQqgAgYwAQF/IABFBEBBAA8LIwBBA2pBfHEhASABIABqQYCIAUsEQEEADwsgASAAaiQAIAELBwBBgAgkAAsHACAAIAFqC0sBBH8gAEUEQEEADwsgAEEBRgRAQQEPC0EAIQFBASECQQIhAwJAA0AgAyAASw0BIAEgAmohBCACIQEgBCECIANBAWohAwwACwsgAgs0AQJ/QQchAkEAIQMCQANAIAMgAU8NASACQR9sIAAgA2otAABqIQIgA0EBaiEDDAALCyACC1wAQRNBFxACQSpHBEBBAA8LQXtBBRACQQBHBEBBAA8LQQAQA0EARwRAQQAPC0EBEANBAUcEQEEADwtBChADQTdHBEBBAA8LQRBBCRAEQYDHl9UDRwRAQQAPC0EBCwsPAQBBEAsJUEhBU0NPTEFS';

export interface PhascolarGraderExports {
  memory: WebAssembly.Memory;
  alloc: (len: number) => number;
  reset_heap: () => void;
  grade_sum: (a: number, b: number) => number;
  grade_fibonacci: (n: number) => number;
  grade_byte_checksum: (ptr: number, len: number) => number;
  run_self_test: () => number;
}

export function decodeGraderWasmBytes(): Uint8Array {
  const binary = atob(GRADER_WASM_BASE64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function computeExpectedChecksum(text: string): number {
  const bytes = new TextEncoder().encode(text);
  let hash = 7;
  for (let i = 0; i < bytes.length; i += 1) {
    hash = (Math.imul(hash, 31) + bytes[i]) >>> 0;
  }
  return hash;
}
