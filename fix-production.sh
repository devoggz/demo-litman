#!/usr/bin/env bash
# Run from the project root (demo-litman): bash fix-production.sh
# Safe to run more than once.
set -euo pipefail

[ -f package.json ] && [ -f prisma/schema.prisma ] && [ -f app/lib/auth.ts ] ||
  { echo "Run this from the demo-litman folder, after auth-admin.sh."; exit 1; }
[ -f .env ] && grep -q '^DATABASE_URL=' .env && grep -q '^AUTH_SECRET=' .env ||
  { echo ".env needs DATABASE_URL and AUTH_SECRET."; exit 1; }
[ -d node_modules ] || npm install

B=".backup-$(date +%Y%m%d-%H%M%S)-prod"; mkdir -p "$B"
tar cf "$B/before.tar" --exclude=node_modules app components utils prisma scripts eslint.config.mjs package.json

echo "==> 1/6 Keeping secrets and backups out of Git"
touch .gitignore
[ -z "$(tail -c1 .gitignore)" ] || echo >> .gitignore
for line in node_modules/ .next/ generated/ .vercel/ '.env*' '.backup-*/' .DS_Store; do
  grep -qxF "$line" .gitignore || echo "$line" >> .gitignore
done
LEAKED=""
if git rev-parse --git-dir >/dev/null 2>&1; then
  LEAKED="$(git log --all --pretty=format: --name-only -- '.env*' '.backup-*' | sort -u | sed '/^$/d;/\.env\.example$/d')"
  git ls-files -z -- '.env*' '.backup-*' | xargs -0 -r git rm --cached -q --
fi

echo "==> 2/6 Adding a pre-build check and the production migration step"
mkdir -p scripts
cat > scripts/prebuild.mjs <<'JS'
// Stops a bad deployment early, with a readable reason
import "dotenv/config";
import { execSync } from "node:child_process";

const { DATABASE_URL = "", AUTH_SECRET = "", VERCEL, VERCEL_ENV } = process.env;
const problems = [];

if (!DATABASE_URL) problems.push("DATABASE_URL is not set.");
else if (VERCEL && /@(localhost|127\.0\.0\.1)[:/]/.test(DATABASE_URL))
  problems.push("DATABASE_URL points to localhost. Use your Neon connection string.");
if (AUTH_SECRET.length < 32) problems.push("AUTH_SECRET is missing or shorter than 32 characters.");

if (problems.length) {
  console.error(`\nBuild stopped:\n- ${problems.join("\n- ")}\nOn Vercel: Project > Settings > Environment Variables.\n`);
  process.exit(1);
}

// Only production deployments change the database
if (VERCEL_ENV === "production") execSync("npx prisma migrate deploy", { stdio: "inherit" });
JS

echo "==> 3/6 Improving make-admin (creates the account if it does not exist)"
cat > scripts/make-admin.ts <<'TS'
import "dotenv/config";
import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client";

const email = process.argv[2]?.trim().toLowerCase();
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// Reads a line without showing it on screen
function askHidden(question: string): Promise<string> {
  process.stdout.write(question);
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() });
  const rl = createInterface({ input: process.stdin, output: silent, terminal: true });

  return new Promise((resolve) =>
    rl.question("", (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    }),
  );
}

async function main() {
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) throw new Error("Usage: npm run make-admin -- you@example.com");

  if (await prisma.user.findUnique({ where: { email } })) {
    await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
  } else {
    console.log(`No account for ${email} yet, so one will be created.`);
    const password = await askHidden("Choose a password (8 to 128 characters): ");

    if (password.length < 8 || password.length > 128) throw new Error("Password must be 8 to 128 characters.");
    if (password !== (await askHidden("Type it again: "))) throw new Error("Passwords do not match.");

    const salt = randomBytes(16).toString("hex");
    const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;

    await prisma.user.create({ data: { email, name: "Admin", role: "ADMIN", passwordHash } });
  }
  console.log(`${email} is now an admin.`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
TS

node <<'JS'
const fs = require("fs");
const edit = (f, fn) => fs.existsSync(f) && fs.writeFileSync(f, fn(fs.readFileSync(f, "utf8")));
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
pkg.scripts.build = "node scripts/prebuild.mjs && next build";
pkg.scripts["make-admin"] = "tsx scripts/make-admin.ts";
fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
edit("eslint.config.mjs", (s) => s.includes('"generated/**"') ? s : s.replace('"scripts/*",', '"scripts/*",\n    "generated/**",'));
// Same security as before, spelled out so the pg warning goes away
edit(".env", (s) => s.replace(/sslmode=(require|prefer|verify-ca)\b/g, "sslmode=verify-full"));
JS

echo "==> 4/6 Fixing the lint and formatting warnings"
npx eslint --fix app components utils hooks redux types config || true
node <<'JS'
const fs = require("fs");
const f = "components/Admin/ProductForm.tsx";
let s = fs.readFileSync(f, "utf8");
if (!s.includes("eslint-disable @next/next/no-img-element"))
  s = s.replace('"use client";\n', '"use client";\n/* eslint-disable @next/next/no-img-element */\n')
    .replace(/[ \t]*\{\/\* eslint-disable-next-line @next\/next\/no-img-element \*\/\}\n/, "");
fs.writeFileSync(f, s);
const p = "components/Common/ProductItem.tsx";
if (fs.existsSync(p))
  fs.writeFileSync(p, fs.readFileSync(p, "utf8").replace('({ item, bgClr = "[#F6F7FB]" }: Props)', "({ item }: Props)"));
JS

echo "==> 5/6 Building locally"
rm -rf .next
npm run build

echo "==> 6/6 Vercel environment variables"
read -r -p "Copy the database settings and AUTH_SECRET to Vercel production now? [y/N] " answer
if [[ "$answer" =~ ^[Yy] ]]; then
  value() { node -e 'require("dotenv").config({quiet:true});process.stdout.write(process.env[process.argv[1]]||"")' "$1"; }
  DIRECT="$(value DIRECT_URL)"; DIRECT="${DIRECT:-$(value DATABASE_URL)}"
  case "$DIRECT" in *@localhost*|*@127.0.0.1*|"") echo "DATABASE_URL in .env is not your Neon address. Fix it and run again."; exit 1;; esac
  # Neon: the app uses the pooled address, migrations use the direct one
  POOLED="$(printf '%s' "$DIRECT" | sed -E '/-pooler\./!s/@(ep-[a-z0-9-]+)\./@\1-pooler./')"
  DIRECT="${DIRECT/-pooler./.}"
  echo "Choose your existing Vercel project. If asked to pull environment variables, answer No."
  npx --yes vercel@latest link
  push() { printf '%s' "$2" | npx --yes vercel@latest env add "$1" production --sensitive --force --yes; }
  push DATABASE_URL "$POOLED"
  push DIRECT_URL "$DIRECT"
  push AUTH_SECRET "$(value AUTH_SECRET)"
fi

if [ -n "$LEAKED" ]; then
  printf '\nWARNING: these files are in your Git history and may hold your database password:\n%s\n' "$LEAKED"
  echo "Reset the password in Neon, create a new AUTH_SECRET, update .env, and run this script again."
fi
cat <<'MSG'

Done. Now create your admin account, then commit and push so Vercel redeploys:
  npm run make-admin -- shop@litman.co.ke
  git add -A && git commit -m "Production fixes" && git push
MSG
