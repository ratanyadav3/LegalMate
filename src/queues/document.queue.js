import { Queue } from "bullmq";
import { Redis } from "ioredis";
import { env } from "../config/env.js";

// The API should fail quickly if Redis is down
const connection = new Redis(env.redisUrl, { maxRetriesPerRequest: 1 });

const queue = new Queue("documents", { connection });

export const enqueue = (versionId) =>
  queue.add(
    "extract",
    { versionId },
    {
      jobId: versionId, // prevents duplicate jobs
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: true,
      removeOnFail: true, // MongoDB keeps the failure
    },
  );
