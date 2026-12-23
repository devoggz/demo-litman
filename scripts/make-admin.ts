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
