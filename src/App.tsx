import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AppShell } from './components/Layout'
import { ProtectedRoute } from './components/ProtectedRoute'
import { LandingPage } from './pages/LandingPage'
import { AdminPage } from './pages/AdminPage'
import { UserManagementPage } from './pages/UserManagementPage'
import { DeletionQueuePage } from './pages/DeletionQueuePage'

function AppRoutes() {
  const { user } = useAuth()

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute allowedRoles={['admin', 'superadmin']}>
            <AppShell>
              <Routes>
                <Route index element={user?.role === 'superadmin' ? <AdminPage section="overview" /> : <Navigate to="/admin/users" replace />} />
                <Route path="accounts" element={<ProtectedRoute allowedRoles={['superadmin']}><AdminPage section="accounts" /></ProtectedRoute>} />
                <Route path="users" element={<ProtectedRoute allowedRoles={['admin']}><UserManagementPage /></ProtectedRoute>} />
                <Route path="deletions" element={<ProtectedRoute allowedRoles={['superadmin']}><DeletionQueuePage /></ProtectedRoute>} />
                <Route path="audit" element={<ProtectedRoute allowedRoles={['superadmin']}><AdminPage section="audit" /></ProtectedRoute>} />
                <Route path="*" element={<Navigate to={user?.role === 'superadmin' ? '/admin' : '/admin/users'} replace />} />
              </Routes>
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to={user ? '/admin' : '/'} replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  )
}
