# Repository for a minimal reproduction of an issue in prisma pool management

## Step to reproduce

1. Install and generate prisma client (`npm install && npx prisma generate`)
2. Init the database (`docker compose up`). You can kill the process once it's done.
3. Start the program (`npx ts-node ./index.ts`). You should see 2 `Transaction started` log, followed by multiple `Deadlock detected` log.
