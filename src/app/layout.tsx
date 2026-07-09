import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/lib/auth/AuthContext'
import { Toaster } from 'react-hot-toast'
import { SeedTrigger } from '@/lib/seed/seedTrigger'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Vertex Stack - AI Provider Credentialing & Enrollment',
  description: 'Eliminate 90-120 day administrative delays in physician onboarding',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="h-full">
      <body className={`${inter.className} h-full antialiased`}>
        <AuthProvider>
          {children}
          <Toaster position="top-right" />
        </AuthProvider>
      </body>
    </html>
  )
}