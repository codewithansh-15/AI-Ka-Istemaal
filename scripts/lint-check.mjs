import fs from "node:fs";
import path from "node:path";

const SRC_DIR = path.join(process.cwd(), "src");

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx|js|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const issues = [];
const files = walk(SRC_DIR);

for (const file of files) {
  const rel = path.relative(process.cwd(), file);
  const content = fs.readFileSync(file, "utf8");

  // 1. Disallow dangerouslySetInnerHTML JSX prop except JSON-LD script in src/app/page.tsx
  if (/dangerouslySetInnerHTML\s*=/.test(content) && rel !== path.join("src", "app", "page.tsx")) {
    issues.push(`${rel}: unexpected dangerouslySetInnerHTML usage`);
  }

  // 2. Disallow hardcoded API key literals
  if (/(sk-[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z\-_]{35}|sk_live_[0-9a-zA-Z]{20,})/.test(content)) {
    issues.push(`${rel}: potential hardcoded secret key detected`);
  }

  // 3. Check <img> tags have an alt attribute
  const imgTags = content.match(/<img\b[^>]*>/g) || [];
  for (const tag of imgTags) {
    if (!/\balt=/.test(tag)) {
      issues.push(`${rel}: <img> tag missing alt attribute`);
    }
  }
}

if (issues.length > 0) {
  console.error("LINT_CHECK_FAILED:\n" + issues.map((i) => ` - ${i}`).join("\n"));
  process.exit(1);
}

console.log(`LINT_CHECK_OK: scanned ${files.length} source files (0 issues)`);
