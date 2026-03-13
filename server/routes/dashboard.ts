import { Router, Request, Response } from "express";
import { db } from "../lib/db/index.js";
import { applications, candidates, jobs } from "../lib/db/schema.js";
import { eq, and, desc, count, sql, gte } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";
import { getQueueStats } from "../lib/queue/queues.js";

const router = Router();

// GET /api/dashboard/stats — dashboard overview stats
router.get("/stats", requireAuth, async (req: Request, res: Response) => {
  try {
    const companyId = req.user!.companyId;

    const [jobCount] = await db
      .select({ count: count() })
      .from(jobs)
      .where(eq(jobs.companyId, companyId));

    const [activeJobCount] = await db
      .select({ count: count() })
      .from(jobs)
      .where(and(eq(jobs.companyId, companyId), eq(jobs.status, "active")));

    const [candidateCount] = await db
      .select({ count: count() })
      .from(candidates)
      .where(eq(candidates.companyId, companyId));

    const [applicationCount] = await db
      .select({ count: count() })
      .from(applications)
      .where(eq(applications.companyId, companyId));

    // Applications by status
    const statusBreakdown = await db
      .select({
        status: applications.status,
        count: count(),
      })
      .from(applications)
      .where(eq(applications.companyId, companyId))
      .groupBy(applications.status);

    // Recent applications (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [recentAppCount] = await db
      .select({ count: count() })
      .from(applications)
      .where(
        and(
          eq(applications.companyId, companyId),
          gte(applications.createdAt, sevenDaysAgo),
        ),
      );

    res.json({
      totalJobs: jobCount?.count || 0,
      activeJobs: activeJobCount?.count || 0,
      totalCandidates: candidateCount?.count || 0,
      totalApplications: applicationCount?.count || 0,
      recentApplications: recentAppCount?.count || 0,
      statusBreakdown: statusBreakdown.reduce(
        (acc, item) => {
          acc[item.status] = item.count;
          return acc;
        },
        {} as Record<string, number>,
      ),
    });
  } catch (err) {
    console.error("Dashboard stats error:", err);
    res.status(500).json({ error: "Failed to get stats" });
  }
});

// GET /api/dashboard/recent — recent applications
router.get("/recent", requireAuth, async (req: Request, res: Response) => {
  try {
    const recentApps = await db
      .select({
        application: applications,
        candidateName: candidates.nameEn,
        candidateNameAr: candidates.nameAr,
        candidateEmail: candidates.email,
        jobTitle: jobs.title,
      })
      .from(applications)
      .leftJoin(candidates, eq(applications.candidateId, candidates.id))
      .leftJoin(jobs, eq(applications.jobId, jobs.id))
      .where(eq(applications.companyId, req.user!.companyId))
      .orderBy(desc(applications.createdAt))
      .limit(10);

    res.json({
      applications: recentApps.map((row) => ({
        ...row.application,
        candidateName: row.candidateName || row.candidateNameAr || "Unknown",
        candidateEmail: row.candidateEmail,
        jobTitle: row.jobTitle,
      })),
    });
  } catch (err) {
    console.error("Recent applications error:", err);
    res.status(500).json({ error: "Failed to get recent applications" });
  }
});

// GET /api/dashboard/queues — queue status
router.get("/queues", requireAuth, async (req: Request, res: Response) => {
  try {
    const stats = await getQueueStats();
    res.json({ queues: stats });
  } catch (err) {
    console.error("Queue stats error:", err);
    res.status(500).json({ error: "Failed to get queue stats" });
  }
});

export default router;
