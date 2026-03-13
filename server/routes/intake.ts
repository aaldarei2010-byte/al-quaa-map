import { Router, Request, Response } from "express";
import multer from "multer";
import { db } from "../lib/db/index.js";
import {
  candidates,
  candidateDocuments,
  applications,
  candidateSources,
  jobs,
} from "../lib/db/schema.js";
import { eq, and } from "drizzle-orm";
import { uploadFile } from "../lib/storage/minio.js";
import { cvParseQueue } from "../lib/queue/queues.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// POST /api/intake/upload — n8n sends CVs here
router.post("/upload", upload.single("file"), async (req: Request, res: Response) => {
  try {
    const {
      jobId,
      companyId,
      email,
      name,
      sourceEmail,
      appliedVia = "email",
    } = req.body;

    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    if (!jobId || !companyId) {
      res.status(400).json({ error: "jobId and companyId required" });
      return;
    }

    // Verify job exists and belongs to company
    const [job] = await db
      .select()
      .from(jobs)
      .where(and(eq(jobs.id, jobId), eq(jobs.companyId, companyId)));

    if (!job) {
      res.status(404).json({ error: "Job not found" });
      return;
    }

    // Upload to MinIO
    const { path: storagePath, size } = await uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      `cvs/${companyId}/${jobId}`,
    );

    // Check if candidate with same email exists
    let candidateId: string;
    if (email) {
      const [existingCandidate] = await db
        .select()
        .from(candidates)
        .where(
          and(
            eq(candidates.email, email),
            eq(candidates.companyId, companyId),
          ),
        );

      if (existingCandidate) {
        candidateId = existingCandidate.id;
      } else {
        const [newCandidate] = await db
          .insert(candidates)
          .values({
            companyId,
            email,
            nameEn: name || null,
          })
          .returning();
        candidateId = newCandidate.id;
      }
    } else {
      const [newCandidate] = await db
        .insert(candidates)
        .values({
          companyId,
          nameEn: name || "Unknown Applicant",
        })
        .returning();
      candidateId = newCandidate.id;
    }

    // Create document record
    const [document] = await db
      .insert(candidateDocuments)
      .values({
        candidateId,
        type: "cv",
        fileName: req.file.originalname,
        fileSize: size,
        mimeType: req.file.mimetype,
        storagePath,
      })
      .returning();

    // Create application
    const [application] = await db
      .insert(applications)
      .values({
        jobId,
        candidateId,
        companyId,
        status: "new",
        appliedVia,
        sourceEmail: sourceEmail || null,
      })
      .returning();

    // Track source with consent pending
    await db.insert(candidateSources).values({
      candidateId,
      sourceType: appliedVia,
      sourceDetail: sourceEmail || `Uploaded CV for job: ${job.title}`,
      consentStatus: "pending",
    });

    // Queue CV for parsing
    await cvParseQueue.add("parse", {
      documentId: document.id,
      candidateId,
      applicationId: application.id,
    });

    res.status(201).json({
      candidateId,
      documentId: document.id,
      applicationId: application.id,
      message: "CV uploaded and queued for processing",
    });
  } catch (err) {
    console.error("Intake upload error:", err);
    res.status(500).json({ error: "Failed to process upload" });
  }
});

// POST /api/intake/log — n8n logs skipped emails
router.post("/log", async (req: Request, res: Response) => {
  try {
    const { email, reason, companyId } = req.body;
    console.log(
      `[Intake] Skipped email from ${email}: ${reason} (company: ${companyId})`,
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to log" });
  }
});

export default router;
