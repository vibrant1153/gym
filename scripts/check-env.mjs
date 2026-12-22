import fs from "node:fs";
import path from "node:path";

/**
 * Parse a local dotenv file without external dependencies and without printing
 * any secret values to stdout or stderr.
 */
function loadDotEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const loaded = {};
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (key) {
      loaded[key] = value;
    }
  }

  return loaded;
}

const envLocalPath = path.resolve(process.cwd(), ".env.local");
const fileValues = loadDotEnvFile(envLocalPath);
const merged = { ...fileValues, ...process.env };

const issues = [];
const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

function checkUrl(key, required) {
  const value = (merged[key] ?? "").trim();
  if (!value) {
    if (required) {
      issues.push(`- ${key}: missing`);
    }
    return;
  }

  try {
    const parsed = new URL(value);
    const isHttps = parsed.protocol === "https:";
    const isLocalHttp = parsed.protocol === "http:" && localHosts.has(parsed.hostname);
    if (!isHttps && !isLocalHttp) {
      issues.push(`- ${key}: must use https:// outside localhost`);
    }
  } catch {
    issues.push(`- ${key}: invalid URL format`);
  }
}

function checkToken(key, required) {
  const value = (merged[key] ?? "").trim();
  if (!value) {
    if (required) {
      issues.push(`- ${key}: missing`);
    }
    return;
  }
  if (/\s/.test(value)) {
    issues.push(`- ${key}: contains whitespace`);
  } else if (value.length < 20) {
    issues.push(`- ${key}: appears incomplete`);
  }
}

checkUrl("NEXT_PUBLIC_APP_URL", false);
checkUrl("NEXT_PUBLIC_SUPABASE_URL", true);
checkToken("NEXT_PUBLIC_SUPABASE_ANON_KEY", true);
checkToken("SUPABASE_SERVICE_ROLE_KEY", false);

if (issues.length > 0) {
  console.error("Environment check failed (secret values are never printed):");
  for (const issue of issues) {
    console.error(issue);
  }
  console.error(
    "\nNext steps:\n1. Copy .env.example to .env.local\n2. Paste your online Supabase Project URL and Anon key from Project Settings -> API\n3. Re-run: npm run env:check",
  );
  process.exit(1);
}

const serviceRoleStatus = (merged.SUPABASE_SERVICE_ROLE_KEY ?? "").trim()
  ? "configured"
  : "not set yet (optional in Brick 01, required starting in Brick 03/04)";

console.log("Environment check passed (all secret values redacted).");
console.log(`- NEXT_PUBLIC_APP_URL: valid`);
console.log(`- NEXT_PUBLIC_SUPABASE_URL: valid`);
console.log(`- NEXT_PUBLIC_SUPABASE_ANON_KEY: configured`);
console.log(`- SUPABASE_SERVICE_ROLE_KEY: ${serviceRoleStatus}`);
