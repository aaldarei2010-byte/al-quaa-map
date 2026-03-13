import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import bcrypt from "bcryptjs";
import * as schema from "../server/lib/db/schema.js";

const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://qura:qura_secret@localhost:5432/qura_recruit",
});

const db = drizzle(pool, { schema });

async function seed() {
  console.log("Seeding database...");

  // Create demo company
  const [company] = await db
    .insert(schema.companies)
    .values({
      name: "Qura AI",
      slug: "qura-ai",
      website: "https://qoura.ai",
      industry: "Technology",
      description: "AI-powered recruitment solutions",
    })
    .returning();
  console.log(`Created company: ${company.name} (${company.id})`);

  // Create admin user
  const passwordHash = await bcrypt.hash("admin123", 12);
  const [admin] = await db
    .insert(schema.users)
    .values({
      companyId: company.id,
      email: "admin@qoura.ai",
      passwordHash,
      name: "Abdulla Admin",
      role: "admin",
    })
    .returning();
  console.log(`Created admin: ${admin.email}`);

  // Create recruiter user
  const [recruiter] = await db
    .insert(schema.users)
    .values({
      companyId: company.id,
      email: "recruiter@qoura.ai",
      passwordHash: await bcrypt.hash("recruiter123", 12),
      name: "Sara Recruiter",
      role: "recruiter",
    })
    .returning();
  console.log(`Created recruiter: ${recruiter.email}`);

  // Create sample jobs
  const [job1] = await db
    .insert(schema.jobs)
    .values({
      companyId: company.id,
      createdById: admin.id,
      title: "Senior Full-Stack Developer",
      description:
        "We are looking for an experienced Full-Stack Developer to join our team. You will be responsible for building and maintaining our web applications using React, Node.js, and PostgreSQL.\n\nResponsibilities:\n- Design and implement new features\n- Code review and mentoring\n- Performance optimization\n- API design and development",
      requirements:
        "- 5+ years of experience in web development\n- Strong proficiency in TypeScript/JavaScript\n- Experience with React and Node.js\n- Database design experience (PostgreSQL preferred)\n- Experience with cloud services (AWS/GCP)",
      skills: [
        "React",
        "TypeScript",
        "Node.js",
        "PostgreSQL",
        "AWS",
        "Docker",
      ],
      location: "Dubai, UAE",
      locationType: "hybrid",
      department: "Engineering",
      experienceMin: 5,
      experienceMax: 10,
      educationLevel: "Bachelor's in Computer Science or equivalent",
      salaryMin: 25000,
      salaryMax: 40000,
      salaryCurrency: "AED",
      status: "active",
    })
    .returning();
  console.log(`Created job: ${job1.title}`);

  const [job2] = await db
    .insert(schema.jobs)
    .values({
      companyId: company.id,
      createdById: admin.id,
      title: "AI/ML Engineer",
      description:
        "Join our AI team to build and deploy machine learning models for our recruitment platform. You will work on NLP, recommendation systems, and candidate matching algorithms.",
      requirements:
        "- 3+ years experience in ML/AI\n- Strong Python skills\n- Experience with NLP and transformers\n- MLOps experience preferred",
      skills: [
        "Python",
        "PyTorch",
        "NLP",
        "Transformers",
        "MLOps",
        "Docker",
      ],
      location: "Remote",
      locationType: "remote",
      department: "AI Team",
      experienceMin: 3,
      experienceMax: 8,
      educationLevel: "Master's or PhD in CS/ML preferred",
      salaryMin: 30000,
      salaryMax: 50000,
      salaryCurrency: "AED",
      status: "active",
    })
    .returning();
  console.log(`Created job: ${job2.title}`);

  // Create sample candidates
  const [candidate1] = await db
    .insert(schema.candidates)
    .values({
      companyId: company.id,
      email: "ahmed.hassan@email.com",
      nameEn: "Ahmed Hassan",
      nameAr: "أحمد حسن",
      headline: "Senior Software Engineer with 7 years experience",
      summary:
        "Experienced full-stack developer specializing in React and Node.js. Built scalable applications serving millions of users. Passionate about clean code and team collaboration.",
      location: "Abu Dhabi, UAE",
      nationality: "Egyptian",
      yearsOfExperience: 7,
      currentTitle: "Senior Software Engineer",
      currentCompany: "TechCorp",
      skills: [
        "React",
        "TypeScript",
        "Node.js",
        "PostgreSQL",
        "AWS",
        "Docker",
        "GraphQL",
      ],
      languages: [
        { language: "Arabic", proficiency: "native" },
        { language: "English", proficiency: "fluent" },
      ],
      education: [
        {
          degree: "Bachelor of Science",
          field: "Computer Science",
          institution: "Cairo University",
          year: 2017,
        },
      ],
      experience: [
        {
          title: "Senior Software Engineer",
          company: "TechCorp",
          location: "Abu Dhabi, UAE",
          start_date: "2021-03",
          end_date: null,
          is_current: true,
          description:
            "Lead developer for the main product platform. Designed microservices architecture and mentored junior developers.",
        },
        {
          title: "Software Engineer",
          company: "StartupXYZ",
          location: "Cairo, Egypt",
          start_date: "2017-06",
          end_date: "2021-02",
          is_current: false,
          description:
            "Full-stack development using React and Node.js. Built internal tools and customer-facing applications.",
        },
      ],
    })
    .returning();
  console.log(`Created candidate: ${candidate1.nameEn}`);

  const [candidate2] = await db
    .insert(schema.candidates)
    .values({
      companyId: company.id,
      email: "fatima.ali@email.com",
      nameEn: "Fatima Ali",
      nameAr: "فاطمة علي",
      headline: "Machine Learning Engineer",
      summary:
        "ML engineer with 4 years of experience in NLP and deep learning. Published research in transformer models for Arabic language processing.",
      location: "Dubai, UAE",
      nationality: "Emirati",
      yearsOfExperience: 4,
      currentTitle: "ML Engineer",
      currentCompany: "AI Solutions",
      skills: [
        "Python",
        "PyTorch",
        "TensorFlow",
        "NLP",
        "Transformers",
        "Docker",
        "AWS SageMaker",
      ],
      languages: [
        { language: "Arabic", proficiency: "native" },
        { language: "English", proficiency: "fluent" },
      ],
      education: [
        {
          degree: "Master of Science",
          field: "Artificial Intelligence",
          institution: "Khalifa University",
          year: 2020,
        },
      ],
      experience: [
        {
          title: "ML Engineer",
          company: "AI Solutions",
          location: "Dubai, UAE",
          start_date: "2020-09",
          end_date: null,
          is_current: true,
          description:
            "Developing NLP models for Arabic text processing. Deployed production ML pipelines on AWS.",
        },
      ],
    })
    .returning();
  console.log(`Created candidate: ${candidate2.nameEn}`);

  // Create sample applications
  const [app1] = await db
    .insert(schema.applications)
    .values({
      jobId: job1.id,
      candidateId: candidate1.id,
      companyId: company.id,
      status: "ai_reviewed",
      aiScore: "82.50",
      aiRecommendation: "strong_match",
      appliedVia: "email",
    })
    .returning();
  console.log(`Created application: ${candidate1.nameEn} → ${job1.title}`);

  const [app2] = await db
    .insert(schema.applications)
    .values({
      jobId: job2.id,
      candidateId: candidate2.id,
      companyId: company.id,
      status: "ai_reviewed",
      aiScore: "91.00",
      aiRecommendation: "strong_match",
      appliedVia: "email",
    })
    .returning();
  console.log(`Created application: ${candidate2.nameEn} → ${job2.title}`);

  // Create sample scores
  await db.insert(schema.candidateScores).values({
    applicationId: app1.id,
    candidateId: candidate1.id,
    jobId: job1.id,
    overallScore: "82.50",
    skillsMatch: "90.00",
    experienceMatch: "85.00",
    educationMatch: "75.00",
    cultureFit: "80.00",
    breakdown: {
      matching_skills: ["React", "TypeScript", "Node.js", "PostgreSQL", "AWS", "Docker"],
      missing_skills: [],
      strengths: ["Strong full-stack experience", "Team leadership", "Clean architecture"],
      concerns: ["No specific GraphQL API design experience mentioned"],
    },
    explanation:
      "Ahmed is a strong match for this role. His 7 years of experience directly align with the requirements, and his current role at TechCorp demonstrates similar responsibilities. His skill set covers all required technologies.",
    model: "gpt-5.4",
    tokensUsed: 1250,
    costUsd: "0.003750",
  });

  await db.insert(schema.candidateScores).values({
    applicationId: app2.id,
    candidateId: candidate2.id,
    jobId: job2.id,
    overallScore: "91.00",
    skillsMatch: "95.00",
    experienceMatch: "88.00",
    educationMatch: "92.00",
    cultureFit: "89.00",
    breakdown: {
      matching_skills: ["Python", "PyTorch", "NLP", "Transformers", "Docker"],
      missing_skills: ["MLOps"],
      strengths: ["Published NLP research", "Arabic language expertise", "Production ML experience"],
      concerns: [],
    },
    explanation:
      "Fatima is an excellent match. Her NLP specialization and Arabic language processing research make her uniquely qualified. Her Master's from Khalifa University adds strong academic credentials.",
    model: "gpt-5.4",
    tokensUsed: 1180,
    costUsd: "0.003540",
  });

  // Create consent records
  await db.insert(schema.candidateSources).values([
    {
      candidateId: candidate1.id,
      sourceType: "email",
      sourceDetail: "Applied via jobs@qoura.ai",
      consentStatus: "granted",
      consentDate: new Date(),
      consentMethod: "email_application",
    },
    {
      candidateId: candidate2.id,
      sourceType: "email",
      sourceDetail: "Applied via jobs@qoura.ai",
      consentStatus: "granted",
      consentDate: new Date(),
      consentMethod: "email_application",
    },
  ]);

  console.log("\nSeed completed successfully!");
  console.log("\nLogin credentials:");
  console.log("  Admin:     admin@qoura.ai / admin123");
  console.log("  Recruiter: recruiter@qoura.ai / recruiter123");

  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
