import { Worker } from "bullmq";
import { Redis } from "ioredis";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { processVersion } from "./workers/processVersion.js";
import { reconcile } from "./workers/reconcile.js";

await mongoose.connect(env.mongoUri);

const connection = new Redis(env.redisUrl, { maxRetriesPerRequest: null });
const worker = new Worker("documents", processVersion, {
  connection,
  concurrency: 2,
});
worker.on("failed", (job, error) => console.error(job?.id, error.name));
worker.on("error", (error) => console.error(error.message));

const sweep = () => reconcile().catch((error) => console.error(error.message));
sweep();
setInterval(sweep, 60_000);
console.log("Worker started");
