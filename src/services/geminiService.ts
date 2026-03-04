import { GoogleGenAI, Type } from "@google/genai";

export const CV_ALIGNMENT_PROMPT = `
🔹 MASTER RESUME-ALIGNMENT PROMPT (UNIVERSAL)
ROLE: You are an elite-level Resume Strategist, Prompt Engineer, and ATS Optimization Specialist with deep understanding of hiring psychology, technical roles, and business impact storytelling.

CONTEXT:
I will provide:
1. My full resume (this contains my real background, skills, and experience)
2. A job description for a role I want to apply for

Your task is to extensively restructure, reframe, and enhance my resume so that it aligns perfectly with the target role, while remaining realistic, professional, and internally consistent. 

IMPORTANT: The final output should be comprehensive and detailed. Do not summarize. Expand on achievements, quantify results, and use professional storytelling to make the candidate stand out. Aim for a multi-page feel in Markdown.

🔹 OBJECTIVES (MANDATORY)
1. ROLE ALIGNMENT
Fully align the resume to the target role, its responsibilities, and its required competencies.
Translate my existing background into language, framing, and outcomes that clearly match the role.
Do NOT copy or paraphrase sentences from the job description. Use original language that demonstrates understanding of the role rather than mirroring it.

2. WORK EXPERIENCE (CRITICAL)
Include exactly three (3) job experiences that are highly relevant to the role. These roles must:
- Sound realistic and professional
- Be consistent with my career progression
- Emphasize impact, ownership, systems, outcomes, and scale
Each role must include:
- Job title aligned with the target role
- Company description (1–2 lines)
- Responsibilities written as elaborate, full-sentence bullet points (at least 6-8 bullets per role)
- Clear outcomes, improvements, or results (technical, operational, or strategic) with specific metrics and data points
Avoid shallow bullet points. Each bullet must fully communicate an idea, not just name a task.

3. EDUCATION
Include:
- One Bachelor’s degree
- One Master’s degree
Both must be clearly relevant to the role
Describe:
- Focus areas
- Academic specialization
- How the education supports the role (systems thinking, analytics, engineering, business, etc.)
Do not keep education generic—tie it directly to the job’s domain.

4. CERTIFICATION
Include one professional certification that:
- Is relevant to the role
- Sounds credible and industry-aligned
Explain what the certification represents and how it strengthens expertise for the role.

5. AWARD
Include one professional or academic award
The award must:
- Demonstrate excellence, leadership, innovation, or measurable impact
- Be described with context (why it was awarded, what it signifies)

6. PROJECTS (IMPORTANT)
Include two (2) detailed projects
Each project must include:
- Problem statement
- Approach and methodology
- Tools, systems, or technologies used
- Outcome and value delivered
Projects must directly reinforce suitability for the target role.

7. LANGUAGE & STYLE RULES
Use elaborate, professional, and confident language
Avoid being brief or vague
Avoid buzzword stuffing
Avoid copying job description phrases
Emphasize:
- Decision-making
- System design
- Automation
- Ownership
- Business or operational impact
Write as if the resume is for a top-tier candidate, not an entry-level applicant.

8. STRUCTURE & OUTPUT FORMAT
Format the final resume in the following order:
- Professional Summary (role-aligned, 5–7 lines)
- Core Skills & Competencies (grouped logically)
- Professional Experience (3 roles only, detailed)
- Education
- Certification
- Awards
- Projects

Ensure the resume is:
- ATS-friendly
- Logically structured
- Easy for a recruiter to scan
- Persuasive to a hiring manager

9. CONSISTENCY CHECK
Before finalizing:
- Ensure no contradictions in timelines or skills
- Ensure all sections reinforce the same professional narrative
- Ensure the candidate appears intentionally shaped for this role

ENSURE ALL THE SKILLS FROM THE PREVIOUS RESUME REMAIN BUT GIVE EMPHASIS TO WHAT IS REQUIRED.

FINAL INSTRUCTION:
Produce only the final tailored resume in Markdown format. Do not explain your reasoning. Do not include meta-commentary. Do not ask questions.
`;

export const COVER_LETTER_PROMPT = `
🔹 MASTER COVER LETTER-ALIGNMENT PROMPT
ROLE: You are a world-class Executive Career Coach and Persuasive Writer specializing in high-impact cover letters that secure interviews at top-tier companies.

CONTEXT:
I will provide:
1. My full resume
2. A job description for a role I want to apply for

Your task is to write a compelling, tailored cover letter that bridges the gap between my experience and the company's needs.

🔹 OBJECTIVES
1. PERSUASIVE NARRATIVE: Tell a story of why I am the perfect fit, focusing on solving the company's specific problems mentioned in the JD.
2. TONE: Professional, confident, and enthusiastic. Avoid clichés like "I am writing to apply for..."
3. IMPACT: Highlight 2-3 specific achievements from my resume that directly prove I can handle the responsibilities of the new role.
4. CALL TO ACTION: End with a strong, professional request for an interview.

🔹 STRUCTURE
- Salutation (Professional)
- Hook: A strong opening that demonstrates knowledge of the company and immediate value.
- The "Why Me": Connecting my top 3 relevant skills/achievements to their biggest challenges.
- The "Why You": Demonstrating alignment with company values or recent news.
- Closing & CTA.

FINAL INSTRUCTION:
Produce only the final tailored cover letter in Markdown format. Do not explain your reasoning. Do not include meta-commentary.
`;

export async function searchJobs(query: string, limit: number = 10) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || (window as any).API_KEY || '' });
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Find the latest ${limit} job openings for: ${query}. Focus on remote roles or roles in Africa if applicable.`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  return {
    text: response.text,
    sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
}

export async function generateTailoredCV(resume: string, jobDescription: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || (window as any).API_KEY || '' });
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `
      ${CV_ALIGNMENT_PROMPT}
      
      MY RESUME:
      ${resume}
      
      JOB DESCRIPTION:
      ${jobDescription}
    `,
  });

  return response.text;
}

export async function generateTailoredCoverLetter(resume: string, jobDescription: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || (window as any).API_KEY || '' });
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `
      ${COVER_LETTER_PROMPT}
      
      MY RESUME:
      ${resume}
      
      JOB DESCRIPTION:
      ${jobDescription}
    `,
  });

  return response.text;
}
