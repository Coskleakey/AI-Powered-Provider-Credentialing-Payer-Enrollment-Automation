 
import { NextRequest, NextResponse } from 'next/server'
import { analyzeDocumentWithGemini } from '@/lib/gemini'

export async function POST(request: NextRequest) {
  try {
    const { providerData } = await request.json()

    // Use Gemini to analyze and suggest form fields
    const analysis = await analyzeDocumentWithGemini(
      JSON.stringify(providerData),
      'general'
    )

    return NextResponse.json({
      success: true,
      data: {
        analysis,
        // Your pdf-lib form generation logic here
      },
    })
  } catch (error) {
    console.error('Error generating forms:', error)
    return NextResponse.json(
      { error: 'Failed to generate forms' },
      { status: 500 }
    )
  }
}