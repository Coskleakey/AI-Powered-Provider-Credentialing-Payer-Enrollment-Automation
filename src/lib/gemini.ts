// src/lib/gemini.ts
import { GoogleGenAI } from '@google/genai';

// Environment validation
if (!process.env.GEMINI_API_KEY) {
  throw new Error("Missing GEMINI_API_KEY in environment variables.");
}

// Initialize Gemini with new SDK
export const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY 
});

// Model configuration - using Gemini 2.5 Flash as requested
export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash-exp';

// Get model with configuration
export const getGeminiModel = () => {
return ai.models.get({ model: GEMINI_MODEL });
};

// CV Parsing Schema (updated for new SDK)
export const CV_PARSING_SCHEMA = {
  type: "OBJECT",
  properties: {
    fullName: { type: "STRING" },
    npiNumber: { type: "STRING" },
    specialties: { 
      type: "ARRAY", 
      items: { type: "STRING" } 
    },
    education: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          institution: { type: "STRING" },
          degree: { type: "STRING" },
          yearCompleted: { type: "NUMBER" },
        },
        required: ["institution", "degree"],
      },
    },
    boardCertifications: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          certification: { type: "STRING" },
          issuer: { type: "STRING" },
          expiryDate: { type: "STRING" },
        },
        required: ["certification", "issuer"],
      },
    },
    workExperience: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          organization: { type: "STRING" },
          role: { type: "STRING" },
          startDate: { type: "STRING" },
          endDate: { type: "STRING" },
        },
        required: ["organization", "role"],
      },
    },
    stateLicenses: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          state: { type: "STRING" },
          licenseNumber: { type: "STRING" },
          expiryDate: { type: "STRING" },
        },
        required: ["state", "licenseNumber"],
      },
    },
  },
  required: ["fullName", "specialties"],
};

// Helper function for structured output with new SDK
export async function getStructuredResponse<T>(
  prompt: string,
  schema: any
): Promise<T> {
  const model = getGeminiModel();
  
 const response = await ai.models.generateContent({
  model: GEMINI_MODEL,
  contents: [{ role: "user", parts: [{ text: prompt }] }],
  config: {
    responseMimeType: "application/json",
    responseSchema: schema,
    temperature: 0.1,
    },
  });

  if (!response.text) {
    throw new Error("No response from Gemini");
  }

  try {
    return JSON.parse(response.text) as T;
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    throw new Error("Invalid response format from Gemini");
  }
}

// CV Parsing function (updated)
export async function parseCVWithGemini(cvText: string) {
  const prompt = `
    You are an expert medical credentialing assistant. Parse the following CV/resume text and extract structured information about a healthcare provider.
    
    Extract the following information if available:
    - Full Name
    - NPI Number
    - Medical Specialties
    - Education (institution, degree, year completed)
    - Board Certifications (certification name, issuer, expiry date)
    - Work Experience (organization, role, start date, end date)
    - State Licenses (state, license number, expiry date)
    
    CV Text:
    ${cvText}
    
    Return the data in JSON format matching the schema provided.
  `;

  return getStructuredResponse(prompt, CV_PARSING_SCHEMA);
}

// Document expiry extraction (updated)
export async function extractExpiryDatesWithGemini(documentText: string) {
  const prompt = `
    You are an expert medical credentialing assistant. Extract all expiry dates and important deadlines from the following document.
    
    For each expiry date found, identify:
    - Document type (e.g., license, certification, insurance)
    - Issuing authority or organization
    - Expiry date in YYYY-MM-DD format
    - Any related reference numbers
    
    Document Text:
    ${documentText}
    
    Return the data in this JSON format:
    {
      "expiryDates": [
        {
          "documentType": "string",
          "issuingAuthority": "string",
          "expiryDate": "string (YYYY-MM-DD)",
          "referenceNumber": "string (optional)"
        }
      ],
      "warnings": ["string (optional)"]
    }
  `;

  const schema = {
    type: "OBJECT",
    properties: {
      expiryDates: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            documentType: { type: "STRING" },
            issuingAuthority: { type: "STRING" },
            expiryDate: { type: "STRING" },
            referenceNumber: { type: "STRING" },
          },
          required: ["documentType", "issuingAuthority", "expiryDate"],
        },
      },
      warnings: {
        type: "ARRAY",
        items: { type: "STRING" },
      },
    },
    required: ["expiryDates"],
  };

  return getStructuredResponse(prompt, schema);
}

// Generic text analysis with Gemini (updated)
export async function analyzeDocumentWithGemini(
  text: string,
  analysisType: "credential" | "compliance" | "general"
) {
  const prompts = {
    credential: `
      Analyze this medical credentialing document and extract:
      - Provider information
      - Qualifications
      - Expiration dates
      - Any compliance issues
      
      Document: ${text}
    `,
    compliance: `
      Review this document for compliance issues:
      - Missing required information
      - Expired documents
      - Formatting issues
      - Potential risks
      
      Document: ${text}
    `,
    general: `
      Analyze this document and provide a summary:
      - Key points
      - Important dates
      - Action items
      
      Document: ${text}
    `,
  };

  const response = await ai.models.generateContent({
  model: GEMINI_MODEL,
  contents: [{ role: "user", parts: [{ text: prompts[analysisType] }] }],
});
  
  return response.text;
}

// Export types for reuse
export type GeminiModelType = ReturnType<typeof getGeminiModel>;