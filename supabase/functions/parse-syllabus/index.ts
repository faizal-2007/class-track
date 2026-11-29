import { GoogleGenAI, Type } from "npm:@google/genai";
import { corsHeaders } from "./cors.ts";

interface ExtractedCourse {
  semester: string;
  course: string;
  course_title: string;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed. Use POST." }),
      {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error:
            "GEMINI_API_KEY secret is not set in Supabase Edge Functions. Run: supabase secrets set GEMINI_API_KEY=your_key",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Parse multipart form data
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid 'file' in request form-data." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      return new Response(
        JSON.stringify({ error: "Uploaded file must be a PDF document." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Convert file to Base64
    const fileBytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    const len = fileBytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(fileBytes[i]);
    }
    const base64Pdf = btoa(binary);

    // Initialize Google Gen AI client
    const ai = new GoogleGenAI({ apiKey });

    // Call Gemini 2.5 Flash with structured output schema and extraction rules
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            data: base64Pdf,
            mimeType: "application/pdf",
          },
        },
        {
          text: "Extract all courses and subjects from this university curriculum PDF according to the exact extraction rules.",
        },
      ],
      config: {
        systemInstruction: `You are an expert university academic curriculum parser specializing in university syllabi, schemes of teaching, course structures, and credit distribution tables.

CRITICAL EXTRACTION RULES:
1. MERGE SEMESTER TABLES: When a semester's course table splits across page breaks, merge all courses under the exact same semester heading (e.g. "I SEMESTER", "II SEMESTER", "III SEMESTER"). Do NOT duplicate or drop semester headings on continuation pages.
2. EXTRACT EVERY ROW: Ignore missing or non-sequential Serial Numbers (Sl. No.) and capture every single valid course row in the table (theory, laboratory, project, internships, seminars).
3. ELECTIVE FORMATTING: For elective groups containing numbered sub-options (e.g. "Professional Elective I" with "1) Introduction to Artificial Intelligence", "2) Introduction to Data Science"), format course_title cleanly to clearly include the elective category name followed by its numbered options.
4. CLEAN ARTIFACTS: Fix obvious OCR or PDF line-break artifacts (e.g., "Professional Elective - I V" -> "Professional Elective - IV", "B. T ech" -> "B.Tech", fragmented course codes, or line wraps inside titles).
5. STRUCTURED SCHEMA: Return a flat JSON array of course objects containing:
   - "semester": Clean semester title (e.g. "I SEMESTER", "III SEMESTER")
   - "course": Official alphanumeric course code (e.g. "BAEC1008A", "21CS31")
   - "course_title": Full course title with any elective options nicely combined.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              semester: {
                type: Type.STRING,
                description: 'The semester heading, e.g., "I SEMESTER", "III SEMESTER"',
              },
              course: {
                type: Type.STRING,
                description: 'The course code, e.g., "BAEC1008A", "21CS31"',
              },
              course_title: {
                type: Type.STRING,
                description: 'The full course name or elective group with clean formatting',
              },
            },
            required: ["semester", "course", "course_title"],
          },
        },
      },
    });

    const responseText = response.text || "[]";
    let extractedCourses: ExtractedCourse[] = [];
    try {
      extractedCourses = JSON.parse(responseText);
    } catch (_parseErr) {
      // Fallback in case raw markdown code block was included
      const cleaned = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
      extractedCourses = JSON.parse(cleaned);
    }

    return new Response(
      JSON.stringify({
        success: true,
        fileName: file.name,
        count: extractedCourses.length,
        courses: extractedCourses,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("parse-syllabus Edge Function error:", message);
    return new Response(
      JSON.stringify({
        success: false,
        error: message || "Failed to parse syllabus PDF",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
