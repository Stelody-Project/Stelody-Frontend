import { SpeedInsights } from '@vercel/speed-insights/react'
import { Analytics } from '@vercel/analytics/react'
import { sanitizeAnalyticsEvent } from './monitoring/web-analytics'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import { createQueryClient } from './query-client'
import { router } from './routing/router'
import { ToastProvider } from '@/shared/ui/toast-provider'

const queryClient = createQueryClient()

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
        {import.meta.env.PROD && (
          <>
            <Analytics mode="production" beforeSend={sanitizeAnalyticsEvent} />
            <SpeedInsights beforeSend={sanitizeAnalyticsEvent} />
          </>
        )}
      </ToastProvider>
    </QueryClientProvider>
  )
}
