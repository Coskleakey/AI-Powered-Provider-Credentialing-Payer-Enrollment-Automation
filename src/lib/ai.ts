// This file now re-exports Gemini functions for backwards compatibility
export {
  genAI,
  getGeminiModel,
  parseCVWithGemini,
  extractExpiryDatesWithGemini,
  analyzeDocumentWithGemini,
  getStructuredResponse,
  CV_PARSING_SCHEMA,
} from './gemini'