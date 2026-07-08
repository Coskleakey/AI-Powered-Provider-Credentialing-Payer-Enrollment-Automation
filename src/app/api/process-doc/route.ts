// src/app/api/documents/extract/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { parseCVWithGemini, extractExpiryDatesWithGemini,   analyzeDocumentWithGemini  } from '@/lib/gemini';
import { supabase } from '@/lib/supabase/client';

// Maximum file size (10MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Supported file types
const SUPPORTED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/tiff',
  'text/plain'
];

export async function POST(request: NextRequest) {
  try {
    // 1. Get the uploaded file
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const documentType = formData.get('documentType') as string || 'credential';
    const providerId = formData.get('providerId') as string | null;

    // 2. Validate file exists
    if (!file) {
      return NextResponse.json(
        { error: 'No file uploaded' },
        { status: 400 }
      );
    }

    // 3. Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit` },
        { status: 400 }
      );
    }

    // 4. Validate file type
    if (!SUPPORTED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type}. Supported: ${SUPPORTED_TYPES.join(', ')}` },
        { status: 400 }
      );
    }

    // 5. Extract text from file
    let text = '';
    try {
      text = await extractTextFromFile(file);
    } catch (error) {
      console.error('Text extraction error:', error);
      return NextResponse.json(
        { error: 'Failed to extract text from file' },
        { status: 500 }
      );
    }

    // 6. Validate text extraction
    if (!text || text.length < 10) {
      return NextResponse.json(
        { error: 'Could not extract sufficient text from file' },
        { status: 400 }
      );
    }

    // 7. Process with Gemini based on document type
    let extractedData = null;
    let processingType = '';

    try {
      if (documentType === 'cv' || documentType === 'resume') {
        extractedData = await parseCVWithGemini(text);
        processingType = 'cv_parsing';
      } else if (documentType === 'license' || documentType === 'certification') {
        extractedData = await extractExpiryDatesWithGemini(text);
        processingType = 'expiry_extraction';
      } else {
        // Generic document analysis
        extractedData = {
          text: text,
          summary: await analyzeDocumentWithGemini(text, 'general'),
          type: 'general'
        };
        processingType = 'general_analysis';
      }
    } catch (error) {
      console.error('Gemini processing error:', error);
      return NextResponse.json(
        { error: 'Failed to process document with AI' },
        { status: 500 }
      );
    }

    // 8. Upload file to Supabase Storage
    let fileUrl = '';
    let fileId = '';

    try {
      const uploadResult = await uploadFileToStorage(file, providerId);
      fileUrl = uploadResult.url;
      fileId = uploadResult.id;
    } catch (error) {
      console.error('File upload error:', error);
      // Continue without storage - return extracted data
    }

    // 9. Save to database if providerId is provided
    let savedRecord = null;
    if (providerId) {
      try {
        savedRecord = await saveDocumentRecord({
          providerId,
          documentType,
          fileName: file.name,
          fileUrl,
          extractedData,
          processingType,
          fileSize: file.size,
        });
      } catch (error) {
        console.error('Database save error:', error);
        // Continue - return extracted data anyway
      }
    }

    // 10. Return successful response
    return NextResponse.json({
      success: true,
      data: {
        extractedData,
        metadata: {
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          processingType,
          documentType,
          fileUrl,
          fileId,
        },
        databaseRecord: savedRecord,
      },
      message: 'Document processed successfully',
    });

  } catch (error) {
    console.error('Document extraction error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper: Extract text from file
async function extractTextFromFile(file: File): Promise<string> {
  const fileType = file.type;

  // For PDFs, we'd use pdf-lib or pdf-parse
  // For images, we'd use Google Vision API or OCR
  // For simplicity, we'll handle text files directly
  // In production, you'd implement proper extraction

  if (fileType === 'text/plain') {
    return await file.text();
  }

  // For PDFs and images, we'll use a simplified approach
  // This is a placeholder - in production you'd use proper OCR
  const buffer = await file.arrayBuffer();
  const text = new TextDecoder().decode(buffer);
  
  // If we couldn't extract meaningful text, throw error
  if (!text || text.length < 10) {
    throw new Error('Could not extract text from file');
  }

  return text;
}

// Helper: Upload file to Supabase Storage
async function uploadFileToStorage(file: File, providerId: string | null) {
  const fileName = `${Date.now()}-${file.name}`;
  const filePath = providerId 
    ? `providers/${providerId}/documents/${fileName}`
    : `documents/${fileName}`;

  const { data, error } = await supabase
    .storage
    .from('documents')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (error) throw error;

  const { data: { publicUrl } } = supabase
    .storage
    .from('documents')
    .getPublicUrl(filePath);

  return {
    id: data?.id || filePath,
    url: publicUrl,
    path: filePath,
  };
}

// Helper: Save document record to database
async function saveDocumentRecord(params: {
  providerId: string;
  documentType: string;
  fileName: string;
  fileUrl: string;
  extractedData: any;
  processingType: string;
  fileSize: number;
}) {
  const { data, error } = await supabase
    .from('enrollment_documents')
    .insert({
      provider_id: params.providerId,
      document_type: params.documentType,
      file_name: params.fileName,
      file_url: params.fileUrl,
      file_size: params.fileSize,
      status: 'processed',
      ai_extracted_data: params.extractedData,
      processing_type: params.processingType,
      processed_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// GET: Retrieve extraction status or history
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const documentId = searchParams.get('id');
  const providerId = searchParams.get('providerId');

  try {
    if (documentId) {
      // Get specific document
      const { data, error } = await supabase
        .from('enrollment_documents')
        .select('*')
        .eq('id', documentId)
        .single();

      if (error) throw error;
      return NextResponse.json({ success: true, data });
    }

    if (providerId) {
      // Get all documents for a provider
      const { data, error } = await supabase
        .from('enrollment_documents')
        .select('*')
        .eq('provider_id', providerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return NextResponse.json({ success: true, data });
    }

    return NextResponse.json(
      { error: 'Missing id or providerId parameter' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error fetching documents:', error);
    return NextResponse.json(
      { error: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}