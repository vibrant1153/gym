import { spawn } from "node:child_process";
import path from "node:path";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const baseUrl = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`;
const playwrightCli = path.resolve(process.cwd(), "node_modules/@playwright/test/cli.js");
const nextCli = path.resolve(process.cwd(), "node_modules/next/dist/bin/next");

async function waitForServer(url, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(`${url}/api/health`);
      if (response.status === 200 || response.status === 503) {
        return;
      }
    } catch {
      // Server not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for Next.js server at ${url}`);
}

async function run() {
  const extraArgs = process.argv.slice(2);
  let server = null;

  if (!process.env.PLAYWRIGHT_BASE_URL) {
    server = spawn(process.execPath, [nextCli, "start", "--port", String(port)], {
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        ALLOW_DEV_LAB: "1",
      },
    });

    server.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      if (text.trim()) {
        process.stderr.write(text);
      }
    });

    await waitForServer(baseUrl);
  }

  let exitCode = 1;
  try {
    exitCode = await new Promise((resolve) => {
      const child = spawn(
        process.execPath,
        [playwrightCli, "test", ...extraArgs],
        {
          stdio: "inherit",
          env: {
            ...process.env,
            PLAYWRIGHT_PORT: String(port),
            PLAYWRIGHT_BASE_URL: baseUrl,
            PLAYWRIGHT_SKIP_WEBSERVER: "1",
          },
        },
      );
      child.on("close", (code) => resolve(code ?? 1));
    });
  } finally {
    if (server && !server.killed) {
      server.kill("SIGKILL");
    }
  }

  process.exit(exitCode);
}

run().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
