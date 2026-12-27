// Vitest loads its modules twice, and fails, when a Windows terminal starts in
// "c:\" instead of "C:\". Start it from the path as the file system spells it.
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";

const { status } = spawnSync(
  process.execPath,
  ["node_modules/vitest/vitest.mjs", ...process.argv.slice(2)],
  { stdio: "inherit", cwd: realpathSync.native(process.cwd()) },
);
process.exit(status ?? 1);
