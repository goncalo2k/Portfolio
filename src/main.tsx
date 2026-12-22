import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.scss'
import App from './App.tsx'

// The backoffice is private and rarely opened, so visitors never download it.
const Admin = lazy(() => import('./admin/admin.tsx'))
const isAdmin = /^\/admin\/?$/.test(window.location.pathname)

// The Worker serves the page for every address. The site has only one, so any other becomes the homepage.
if (!isAdmin && window.location.pathname !== '/') {
  window.history.replaceState(null, '', `/${window.location.hash}`)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdmin ? <Suspense><Admin /></Suspense> : <App />}
  </StrictMode>,
)
