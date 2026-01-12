'use client'
 
import { useReportWebVitals } from 'next/web-vitals'
 
export function PerformanceMonitor() {
  useReportWebVitals((metric) => {
    // In a real app, send this to your analytics service
    console.log('[Web Vitals]', metric)
  })
 
  return null
}
