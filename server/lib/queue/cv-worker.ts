import { Worker, Job, type ConnectionOptions } from "bullmq";
import { db } from "../db/index.js";
import {
  candidates,
  candidateDocuments,
  applications,
  candidateScores,
} from "../db/schema.js";
import { eq } from "drizzle-orm";
import { aiComplete } from "../ai/client.js";
import { CV_PARSE_PROMPT, CANDIDATE_EVALUATE_PROMPT } from "../ai/prompts.js";
import { getFile } from "../storage/minio.js";
import { cvEvaluateQueue, redisConnection } from "./queues.js";

// CV Parse Worker — Tier 1 (Qwen3-30B)
export function startCVParseWorker() {
  const worker = new Worker(
    "cv-parse",
    async (job: Job) => {
      const { documentId, candidateId, applicationId } = job.data;

      // Get document from DB
      const [doc] = await db
        .select()
        .from(candidateDocuments)
        .where(eq(candidateDocuments.id, documentId));
      if (!doc) throw new Error(`Document ${documentId} not found`);

      // Get file content from MinIO
      let textContent = doc.extractedText || "";

      if (!textContent && doc.storagePath) {
        try {
          const fileBuffer = await getFile(doc.storagePath);
          textContent = fileBuffer.toString("utf-8");
        } catch {
          textContent = "Could not extract text from file";
        }
      }

      // Parse CV with Qwen3-30B
      const result = await aiComplete({
        model: "qwen3-30b",
        messages: [
          { role: "system", content: "You are a CV parsing assistant." },
          { role: "user", content: CV_PARSE_PROMPT + textContent },
        ],
        temperature: 0.1,
      });

      let parsedData: Record<string, unknown>;
      try {
        parsedData = JSON.parse(result.content);
      } catch {
        parsedData = { raw_response: result.content };
      }

      // Update document with parsed data
      await db
        .update(candidateDocuments)
        .set({
          parsedData,
          aiModel: result.model,
          parseTokensUsed: result.tokensUsed.total,
          parseCostUsd: String(result.costUsd),
        })
        .where(eq(candidateDocuments.id, documentId));

      // Update candidate with parsed info
      const updateData: Record<string, unknown> = {
        parsedData,
        updatedAt: new Date(),
      };
      if (parsedData.name_en)
        updateData.nameEn = parsedData.name_en as string;
      if (parsedData.name_ar)
        updateData.nameAr = parsedData.name_ar as string;
      if (parsedData.email) updateData.email = parsedData.email as string;
      if (parsedData.phone) updateData.phone = parsedData.phone as string;
      if (parsedData.headline)
        updateData.headline = parsedData.headline as string;
      if (parsedData.summary)
        updateData.summary = parsedData.summary as string;
      if (parsedData.location)
        updateData.location = parsedData.location as string;
      if (parsedData.nationality)
        updateData.nationality = parsedData.nationality as string;
      if (parsedData.years_of_experience)
        updateData.yearsOfExperience =
          parsedData.years_of_experience as number;
      if (parsedData.current_title)
        updateData.currentTitle = parsedData.current_title as string;
      if (parsedData.current_company)
        updateData.currentCompany = parsedData.current_company as string;
      if (parsedData.skills) updateData.skills = parsedData.skills;
      if (parsedData.languages) updateData.languages = parsedData.languages;
      if (parsedData.education) updateData.education = parsedData.education;
      if (parsedData.experience)
        updateData.experience = parsedData.experience;

      await db
        .update(candidates)
        .set(updateData)
        .where(eq(candidates.id, candidateId));

      // Queue evaluation if there's an application
      if (applicationId) {
        await cvEvaluateQueue.add("evaluate", {
          applicationId,
          candidateId,
        });
      }

      return { parsed: true, model: result.model, cost: result.costUsd };
    },
    {
      connection: redisConnection as ConnectionOptions,
      concurrency: 3,
    },
  );

  worker.on("failed", (job, err) => {
    console.error(`CV parse job ${job?.id} failed:`, err.message);
  });

  return worker;
}

// CV Evaluate Worker — Tier 2 (GPT-5.4)
export function startCVEvaluateWorker() {
  const worker = new Worker(
    "cv-evaluate",
    async (job: Job) => {
      const { applicationId, candidateId } = job.data;

      // Get application with job details
      const [app] = await db
        .select()
        .from(applications)
        .where(eq(applications.id, applicationId));
      if (!app) throw new Error(`Application ${applicationId} not found`);

      // Get candidate
      const [candidate] = await db
        .select()
        .from(candidates)
        .where(eq(candidates.id, candidateId));
      if (!candidate) throw new Error(`Candidate ${candidateId} not found`);

      // Get job
      const { jobs } = await import("../db/schema.js");
      const [jobRecord] = await db
        .select()
        .from(jobs)
        .where(eq(jobs.id, app.jobId));
      if (!jobRecord) throw new Error(`Job ${app.jobId} not found`);

      const prompt = CANDIDATE_EVALUATE_PROMPT.replace(
        "{job_details}",
        JSON.stringify({
          title: jobRecord.title,
          description: jobRecord.description,
          requirements: jobRecord.requirements,
          skills: jobRecord.skills,
          experience_min: jobRecord.experienceMin,
          education_level: jobRecord.educationLevel,
        }),
      ).replace(
        "{candidate_profile}",
        JSON.stringify({
          name: candidate.nameEn || candidate.nameAr,
          headline: candidate.headline,
          summary: candidate.summary,
          skills: candidate.skills,
          experience: candidate.experience,
          education: candidate.education,
          years_of_experience: candidate.yearsOfExperience,
          current_title: candidate.currentTitle,
        }),
      );

      const result = await aiComplete({
        model: "gpt-5.4",
        messages: [
          {
            role: "system",
            content: "You are an expert technical recruiter.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.3,
      });

      let scoreData: Record<string, unknown>;
      try {
        scoreData = JSON.parse(result.content);
      } catch {
        scoreData = { overall_score: 50, explanation: result.content };
      }

      // Save score
      await db.insert(candidateScores).values({
        applicationId,
        candidateId,
        jobId: app.jobId,
        overallScore: String(scoreData.overall_score || 50),
        skillsMatch: scoreData.skills_match
          ? String(scoreData.skills_match)
          : null,
        experienceMatch: scoreData.experience_match
          ? String(scoreData.experience_match)
          : null,
        educationMatch: scoreData.education_match
          ? String(scoreData.education_match)
          : null,
        cultureFit: scoreData.culture_fit
          ? String(scoreData.culture_fit)
          : null,
        breakdown: scoreData.breakdown || null,
        explanation: (scoreData.explanation as string) || null,
        model: "gpt-5.4",
        tokensUsed: result.tokensUsed.total,
        costUsd: String(result.costUsd),
      });

      // Update application with score and status
      await db
        .update(applications)
        .set({
          aiScore: String(scoreData.overall_score || 50),
          aiRecommendation: (scoreData.recommendation as string) || null,
          status: "ai_reviewed",
          statusChangedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(applications.id, applicationId));

      return {
        scored: true,
        score: scoreData.overall_score,
        cost: result.costUsd,
      };
    },
    {
      connection: redisConnection as ConnectionOptions,
      concurrency: 2,
    },
  );

  worker.on("failed", (job, err) => {
    console.error(`CV evaluate job ${job?.id} failed:`, err.message);
  });

  return worker;
}
