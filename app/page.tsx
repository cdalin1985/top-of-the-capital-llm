'use client'
import { useState } from 'react'
import { login } from './actions/auth'

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsLoading(true)
    setError(null)
    const result = await login(formData)
    if (result?.error) {
      setError(result.error)
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#06080f] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <h1 className="text-4xl font-black italic uppercase tracking-tighter text-white text-center mb-2">
          Top of the <span className="text-emerald-500">Capital</span>
        </h1>
        <p className="text-slate-500 text-center mb-8 text-sm font-bold uppercase tracking-widest">Helena Pool League</p>

        <form action={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 text-red-400 text-sm text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Email Address</label>
            <input
              name="email"
              type="email"
              required
              className="w-full bg-[#121721] border border-white/5 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Password</label>
            <input
              name="password"
              type="password"
              required
              className="w-full bg-[#121721] border border-white/5 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-4 rounded-2xl transition-all shadow-[0_0_30px_rgba(16,185,129,0.3)] uppercase tracking-widest disabled:opacity-50"
          >
            {isLoading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-8 text-center text-[10px] text-slate-600 font-bold uppercase tracking-widest">
          Default Password: ChangeMe123!
        </p>
      </div>
    </div>
  )
}
