 
import { NextRequest, NextResponse } from 'next/server'
import { extractExpiryDatesWithGemini } from '@/lib/gemini'

export async function POST(request: NextRequest) {
  try {
    const { documentText } = await request.json()

    if (!documentText) {
      return NextResponse.json(
        { error: 'Document text is required' },
        { status: 400 }
      )
    }

    // Extract expiry dates using Gemini
    const result = await extractExpiryDatesWithGemini(documentText)

    return NextResponse.json({
      success: true,
      data: result,
    })
  } catch (error) {
    console.error('Error processing document:', error)
    return NextResponse.json(
      { error: 'Failed to process document' },
      { status: 500 }
    )
  }
}