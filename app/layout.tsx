import './globals.css'
import { PerformanceMonitor } from '@/components/PerformanceMonitor'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-black antialiased">
        <PerformanceMonitor />
        {children}
      </body>
    </html>
  )
}
