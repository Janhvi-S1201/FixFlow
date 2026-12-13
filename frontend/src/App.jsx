import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ErrorBoundary from './components/ErrorBoundary'
import { ProtectedRoute } from './components/ProtectedRoute'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import { Login, Register } from './pages/auth'
import ResidentDashboard from './pages/ResidentDashboard'
import AdminDashboard from './pages/AdminDashboard'
import TechnicianDashboard from './pages/TechnicianDashboard'
import ComplaintListPage from './pages/ComplaintListPage'
import NewComplaint from './pages/NewComplaint'
import ComplaintDetails from './pages/ComplaintDetails'
import NotificationsPage from './pages/NotificationsPage'
import Profile from './pages/Profile'
import { AdminTechnicians, AdminResidents } from './pages/AdminUsers'

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Shared authenticated pages */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/profile" element={<Profile />} />

                {/* Resident */}
                <Route element={<ProtectedRoute roles={['resident']} />}>
                  <Route path="/resident/dashboard" element={<ResidentDashboard />} />
                  <Route path="/resident/complaints" element={<ComplaintListPage role="resident" />} />
                  <Route path="/resident/complaints/new" element={<NewComplaint />} />
                  <Route path="/resident/complaints/:id" element={<ComplaintDetails />} />
                </Route>

                {/* Admin */}
                <Route element={<ProtectedRoute roles={['admin']} />}>
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/admin/complaints" element={<ComplaintListPage role="admin" />} />
                  <Route path="/admin/complaints/:id" element={<ComplaintDetails />} />
                  <Route path="/admin/technicians" element={<AdminTechnicians />} />
                  <Route path="/admin/residents" element={<AdminResidents />} />
                </Route>

                {/* Technician */}
                <Route element={<ProtectedRoute roles={['technician']} />}>
                  <Route path="/technician/dashboard" element={<TechnicianDashboard />} />
                  <Route path="/technician/tasks" element={<ComplaintListPage role="technician" />} />
                  <Route path="/technician/tasks/:id" element={<ComplaintDetails />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  )
}
