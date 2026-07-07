 
import { NextRequest, NextResponse } from 'next/server'
import { parseCVWithGemini } from '@/lib/gemini'

export async function POST(request: NextRequest) {
  try {
    const { cvText } = await request.json()

    if (!cvText) {
      return NextResponse.json(
        { error: 'CV text is required' },
        { status: 400 }
      )
    }

    // Parse CV using Gemini
    const parsedData = await parseCVWithGemini(cvText)

    return NextResponse.json({
      success: true,
      data: parsedData,
    })
  } catch (error) {
    console.error('Error parsing CV:', error)
    return NextResponse.json(
      { error: 'Failed to parse CV' },
      { status: 500 }
    )
  }
}