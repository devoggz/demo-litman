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
