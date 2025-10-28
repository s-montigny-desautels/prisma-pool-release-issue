import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";
import { exec } from "node:child_process";
import { promisify } from "node:util";
import "dotenv/config";

const execPromise = promisify(exec);

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  // Set the max connection low, to see the problem sooner.
  max: 2,
});

const client = new PrismaClient({ adapter });

function sleep(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}

console.log("Start docker");
await execPromise("docker compose up -d");
await sleep(2_000);

// Prisma throw a unhandledRejection, catch it to don't crash the process.
// In my opinion, it should not happen.
process.on("unhandledRejection", () => {});

async function main() {
  // Keep process alive
  setInterval(() => {}, 1 << 30);

  while (true) {
    const timeout = new Promise((res) =>
      setTimeout(() => res("timeout"), 5_000),
    );
    const tx = client
      .$transaction(async (tx) => {
        console.log("Starting transaction");
        await tx.$queryRaw`SELECT 1`;

        // Emulate a network error, by restarting the database
        await execPromise("docker compose down");
        await execPromise("docker compose up -d");

        // Wait for docker to be up and running
        await sleep(2_000);

        await tx.$queryRaw`SELECT 1`;
        console.log("Transaction done");
      })
      // Don't crash on error
      .catch(() => {});

    const res = await Promise.race([tx, timeout]);
    if (res === "timeout") {
      console.log("Deadlock detected");
    }
  }
}

void main();
