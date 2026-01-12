'use server'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { withPerformanceTracking } from '@/utils/performance'

export async function login(formData: FormData) {
  return withPerformanceTracking('login', async () => {
    console.log("---------------------------------------")
    console.log("👉 SIGN IN BUTTON CLICKED")
    
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    console.log("📧 Attempting login for:", email)

    try {
      const supabase = await createClient()
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })

      if (error) {
        console.error("❌ LOGIN ERROR:", error.message)
        return { error: error.message }
      }

      console.log("✅ LOGIN SUCCESSFUL for ID:", data.user.id)
      console.log("🚀 Redirecting to /dashboard...")
    } catch (err) {
      console.error("💥 CRITICAL SYSTEM ERROR:", err)
      return { error: "System error. Check terminal." }
    }

    // Redirect must happen outside the try/catch block in some Next.js versions
    redirect('/dashboard')
  })
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}
