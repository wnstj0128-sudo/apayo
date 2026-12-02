import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
for (const [command, args] of [
  ["python", ["scripts/anatomy/fetch.py"]],
  ["python", ["scripts/anatomy/fetch-bonehub.py"]],
  ["python", ["scripts/anatomy/inventory.py"]],
  [
    process.execPath,
    ["--max-old-space-size=8192", "scripts/anatomy/build.mjs"],
  ],
  [process.execPath, ["--max-old-space-size=8192", "scripts/anatomy/build-female-skeleton.mjs"]],
  [process.execPath, ["scripts/anatomy/report.mjs"]],
]) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, PYTHONUTF8: "1" },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
