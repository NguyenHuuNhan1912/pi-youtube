import "server-only";
import { connection } from "next/server";

/** Waits for a real request, so the result is never baked in at build time. */
export async function requestTime() {
  await connection();
  return Date.now();
}
