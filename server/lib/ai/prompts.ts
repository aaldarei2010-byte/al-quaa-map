// All AI prompt templates for Qura Recruit

export const CV_PARSE_PROMPT = `You are a professional CV/resume parser. Extract structured data from the following CV text.

Return a JSON object with EXACTLY this structure:
{
  "name_en": "Full name in English (or transliterated if Arabic only)",
  "name_ar": "Full name in Arabic (if available, null otherwise)",
  "email": "email@example.com",
  "phone": "+971XXXXXXXXX",
  "headline": "Brief professional headline",
  "summary": "2-3 sentence professional summary",
  "location": "City, Country",
  "nationality": "Nationality",
  "years_of_experience": 5,
  "current_title": "Current Job Title",
  "current_company": "Current Company Name",
  "skills": ["skill1", "skill2"],
  "languages": [{"language": "English", "proficiency": "native"}],
  "education": [
    {
      "degree": "Bachelor of Science",
      "field": "Computer Science",
      "institution": "University Name",
      "year": 2020,
      "gpa": "3.8/4.0"
    }
  ],
  "experience": [
    {
      "title": "Job Title",
      "company": "Company Name",
      "location": "City, Country",
      "start_date": "2020-01",
      "end_date": "2023-06",
      "is_current": false,
      "description": "Brief description of role and achievements"
    }
  ],
  "certifications": ["Cert 1", "Cert 2"]
}

IMPORTANT:
- Extract ALL information available in the CV
- Support both English and Arabic CVs
- If a field is not found, use null
- For years_of_experience, calculate from work history if not explicitly stated
- Return ONLY valid JSON, no explanation text

CV TEXT:
`;

export const CANDIDATE_EVALUATE_PROMPT = `You are an expert technical recruiter evaluating a candidate for a job position.

Evaluate the candidate against the job requirements and provide a detailed scoring.

Return a JSON object with EXACTLY this structure:
{
  "overall_score": 85.0,
  "skills_match": 90.0,
  "experience_match": 80.0,
  "education_match": 75.0,
  "culture_fit": 70.0,
  "breakdown": {
    "matching_skills": ["skill1", "skill2"],
    "missing_skills": ["skill3"],
    "experience_relevance": "Description of how experience aligns",
    "education_relevance": "Description of education fit",
    "strengths": ["strength1", "strength2"],
    "concerns": ["concern1"],
    "standout_factors": ["factor1"]
  },
  "explanation": "2-3 paragraph explanation of the evaluation for the recruiter",
  "recommendation": "strong_match | good_match | partial_match | weak_match"
}

IMPORTANT:
- Scores are 0-100
- Be fair and objective
- Consider transferable skills
- NEVER auto-reject — every candidate gets a full evaluation
- Explain reasoning clearly for the recruiter
- Consider both English and Arabic qualifications

JOB DETAILS:
{job_details}

CANDIDATE PROFILE:
{candidate_profile}
`;

export const TALENT_REDISCOVERY_PROMPT = `You are an AI talent matcher. Given a job description, evaluate how well this existing candidate from the talent pool matches.

Consider:
1. Skills overlap (technical and soft skills)
2. Experience relevance
3. Career trajectory alignment
4. Location and availability
5. Industry experience

Return a JSON object:
{
  "match_score": 85.0,
  "reason": "2-3 sentence explanation of why this candidate is a match",
  "key_matches": ["match1", "match2"],
  "gaps": ["gap1"],
  "recommendation": "Suggested approach for reaching out"
}

JOB:
{job_details}

CANDIDATE:
{candidate_profile}
`;

export const VIDEO_REQUEST_EMAIL_PROMPT = `Generate a professional, warm email requesting a 1-2 minute video introduction from a shortlisted candidate.

Requirements:
- Professional but approachable tone
- Mention the specific job they applied for
- Explain the video is a brief introduction (1-2 minutes max)
- Provide clear instructions on what to cover
- Include the video submission link
- Generate both English and Arabic versions

Context:
- Candidate name: {candidate_name}
- Job title: {job_title}
- Company name: {company_name}
- Video submission URL: {video_url}

Return a JSON object:
{
  "subject_en": "Email subject in English",
  "body_en": "Full email body in English (HTML)",
  "subject_ar": "Email subject in Arabic",
  "body_ar": "Full email body in Arabic (HTML)"
}
`;

export const CANDIDATE_SUMMARY_PROMPT = `Summarize the following candidate profile in 2-3 concise sentences for a recruiter. Highlight key strengths, experience level, and notable skills.

CANDIDATE DATA:
{candidate_data}

Return just the summary text, no JSON.
`;
