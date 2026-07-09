'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '@/lib/auth/AuthContext'

export default function Home() {
  const router = useRouter()

  const {
    user,
    isLoading,
    signIn,
    signUp,
    signInWithGoogle,
  } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [isSignUp, setIsSignUp] = useState(false)

  useEffect(() => {
    if (!isLoading && user) {
      router.replace('/dashboard')
    }
  }, [user, isLoading, router])

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault()

    if (!email.trim()) {
      toast.error('Email is required')
      return
    }

    if (!password.trim()) {
      toast.error('Password is required')
      return
    }

    setLoading(true)

    try {
      if (isSignUp) {
        const { error } = await signUp(email, password)

        if (error) {
          toast.error(error.message)
          return
        }

        toast.success(
          'Account created successfully. Please check your email to verify your account.'
        )

        setIsSignUp(false)
        setEmail('')
        setPassword('')
      } else {
        const { error } = await signIn(email, password)

        if (error) {
          toast.error(error.message)
          return
        }

        toast.success('Welcome back!')

        router.push('/dashboard')
      }
    } catch (err) {
      toast.error('Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    try {
      await signInWithGoogle()
    } catch {
      toast.error('Google sign in failed.')
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
      </div>
    )
  }

  if (user) return null

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">

      {/* ===========================================
          LEFT PANEL
      ============================================ */}

      <div className="relative hidden overflow-hidden bg-slate-950 lg:flex lg:flex-col lg:justify-between">

        {/* Background Glow */}

        <div className="absolute -top-52 -right-32 h-[450px] w-[450px] rounded-full bg-blue-600/20 blur-3xl" />

        <div className="absolute bottom-0 left-0 h-[300px] w-[300px] rounded-full bg-cyan-500/10 blur-3xl" />

        {/* Grid */}

        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, white 1px, transparent 1px),linear-gradient(to bottom, white 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        {/* Header */}

        <div className="relative z-10 p-10">

          <div className="flex items-center gap-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-bold">
              V
            </div>

            <div>

              <h2 className="text-lg font-semibold text-white">
                Vertex Stack
              </h2>

              <p className="text-xs text-slate-400">
                AI Provider Credentialing Platform
              </p>

            </div>

          </div>

        </div>

        {/* Hero */}

        <div className="relative z-10 px-10">

          <p className="text-xs uppercase tracking-[0.3em] text-blue-400 font-medium">
            Built for Healthcare
          </p>

          <h1 className="mt-5 max-w-xl text-5xl font-semibold leading-tight text-white">

            AI-powered credentialing for modern healthcare organizations.

          </h1>

          <p className="mt-8 max-w-lg text-lg leading-8 text-slate-400">

            Automate provider onboarding, credential verification,
            enrollment workflows, and document management with AI.

          </p>

          <div className="mt-12 grid grid-cols-2 gap-5">

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">

              <p className="text-3xl font-bold text-white">

                90%

              </p>

              <p className="mt-2 text-sm text-slate-400">

                Faster provider onboarding

              </p>

            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">

              <p className="text-3xl font-bold text-white">

                24/7

              </p>

              <p className="mt-2 text-sm text-slate-400">

                AI document verification

              </p>

            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">

              <p className="text-3xl font-bold text-white">

                100+

              </p>

              <p className="mt-2 text-sm text-slate-400">

                Document types supported

              </p>

            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">

              <p className="text-3xl font-bold text-white">

                HIPAA

              </p>

              <p className="mt-2 text-sm text-slate-400">

                Security-first architecture

              </p>

            </div>

          </div>

        </div>

        {/* Footer */}

        <div className="relative z-10 p-10">

          <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-6">

            <p className="text-sm text-blue-300">

              "Vertex Stack reduced credentialing bottlenecks
              by automating repetitive paperwork and document
              verification."

            </p>

            <div className="mt-5">

              <p className="font-semibold text-white">

                Designed for

              </p>

              <p className="text-sm text-slate-400">

                Hospitals • Medical Groups • Billing Companies

              </p>

            </div>

          </div>

        </div>

      </div>

      {/* ===========================================
          RIGHT PANEL
      ============================================ */}

      <div className="flex min-h-screen items-center justify-center px-6 py-10">

        <div className="w-full max-w-md">

          {/* Mobile Logo */}

          <div className="mb-10 flex items-center gap-3 lg:hidden">

            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 font-bold text-white">
              V
            </div>

            <div>

              <h2 className="font-semibold text-slate-900">

                Vertex Stack

              </h2>

              <p className="text-xs text-slate-500">

                AI Credentialing Platform

              </p>

            </div>

          </div>

          <div>

            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">

              {isSignUp
                ? 'Create your account'
                : 'Welcome back'}

            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500">

              {isSignUp
                ? 'Create your workspace and start automating provider credentialing.'
                : 'Sign in to continue managing providers, enrollments, and AI-powered document processing.'}

            </p>

          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-10 space-y-5"
          >
                        <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@hospital.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm transition focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>

                {!isSignUp && (
                  <button
                    type="button"
                    className="text-sm font-medium text-blue-600 hover:text-blue-700"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              <input
                id="password"
                name="password"
                type="password"
                autoComplete={
                  isSignUp ? 'new-password' : 'current-password'
                }
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm transition focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus:ring-4 focus:ring-slate-900/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}

              {loading
                ? isSignUp
                  ? 'Creating Account...'
                  : 'Signing In...'
                : isSignUp
                ? 'Create Account'
                : 'Sign In'}
            </button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>

            <div className="relative flex justify-center">
              <span className="bg-slate-50 px-4 text-xs uppercase tracking-wider text-slate-400">
                or continue with
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-slate-200"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
            >
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />

              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />

              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />

              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>

            Continue with Google
          </button>

          <div className="mt-8 text-center">

            <p className="text-sm text-slate-500">

              {isSignUp
                ? 'Already have an account?'
                : "Don't have an account?"}

            </p>

            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp)
                setEmail('')
                setPassword('')
              }}
              className="mt-2 font-semibold text-blue-600 transition hover:text-blue-700"
            >
              {isSignUp
                ? 'Sign In'
                : 'Create an Account'}
            </button>

          </div>

          <div className="mt-12 border-t border-slate-200 pt-6">

            <div className="flex items-center justify-between text-xs text-slate-400">

              <span>
                © {new Date().getFullYear()} Vertex Stack
              </span>

              <div className="flex items-center gap-4">

                <button
                  type="button"
                  className="hover:text-slate-600"
                >
                  Privacy
                </button>

                <button
                  type="button"
                  className="hover:text-slate-600"
                >
                  Terms
                </button>

                <button
                  type="button"
                  className="hover:text-slate-600"
                >
                  Support
                </button>

              </div>

            </div>

          </div>

        </div>

      </div>

    </div>
  )
}