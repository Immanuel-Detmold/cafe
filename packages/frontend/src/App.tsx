import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'

import { RouteFallback } from './components/RouteFallback'
import { ThemeProvider } from './components/theme-provider'
import { usePersistentScroll } from './lib/usePersistentScroll'
import { router } from './router'

// {defaultOptions: {queries: {staleTime: 1000 * 2}}}
export const queryClient = new QueryClient()

function App() {
  // Fenster-Scroll (öffentliche Seiten); Admin-Container: siehe Navigation.tsx
  usePersistentScroll('window')
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
        <RouterProvider router={router} fallbackElement={<RouteFallback />} />
      </ThemeProvider>
    </QueryClientProvider>
  )
}
export default App
