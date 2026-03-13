import { Queue, Worker, Job, type ConnectionOptions } from "bullmq";
import IORedis from "ioredis";

const connection = new IORedis(
  process.env.REDIS_URL || "redis://localhost:6379",
  { maxRetriesPerRequest: null },
) as unknown as ConnectionOptions;

// ============ QUEUE DEFINITIONS ============

export const emailSendQueue = new Queue("email-send", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export const cvParseQueue = new Queue("cv-parse", {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export const cvEvaluateQueue = new Queue("cv-evaluate", {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export const embeddingGenerateQueue = new Queue("embedding-generate", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 3000 },
    removeOnComplete: 200,
    removeOnFail: 500,
  },
});

export const importProcessQueue = new Queue("import-process", {
  connection,
  defaultJobOptions: {
    attempts: 1,
    removeOnComplete: 50,
    removeOnFail: 100,
  },
});

// ============ QUEUE STATUS ============

export async function getQueueStats() {
  const queues = [
    { name: "email-send", queue: emailSendQueue },
    { name: "cv-parse", queue: cvParseQueue },
    { name: "cv-evaluate", queue: cvEvaluateQueue },
    { name: "embedding-generate", queue: embeddingGenerateQueue },
    { name: "import-process", queue: importProcessQueue },
  ];

  const stats = await Promise.all(
    queues.map(async ({ name, queue }) => {
      const [waiting, active, completed, failed] = await Promise.all([
        queue.getWaitingCount(),
        queue.getActiveCount(),
        queue.getCompletedCount(),
        queue.getFailedCount(),
      ]);
      return { name, waiting, active, completed, failed };
    }),
  );

  return stats;
}

export { connection as redisConnection };
