import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

// 1) Map esg_* → DATABASE_URL / DIRECT_URL and write .env
const prepare = spawnSync(process.execPath, ["scripts/prepare-db-env.mjs"], {
  stdio: "inherit",
  env: process.env,
});
if (prepare.status !== 0) process.exit(prepare.status ?? 1);

function run(command, args) {
  console.log(`\n> ${command} ${args.join(" ")}\n`);
  const result = spawnSync(command, args, {
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// 2) Always regenerate client from current schema (postgresql)
run("npx", ["prisma", "generate"]);

// 3) Apply migrations (tables already seeded from laptop are fine)
run("npx", ["prisma", "migrate", "deploy"]);

// 4) Build Next
run("npx", ["next", "build"]);
