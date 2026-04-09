import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import AppLayout from './components/AppLayout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Items from './pages/Items.jsx'
import Categories from './pages/Categories.jsx'
import Makers from './pages/Makers.jsx'
import Stock from './pages/Stock.jsx'
import GlobalStock from './pages/GlobalStock.jsx'
import Shipments from './pages/Shipments.jsx'
import Reports from './pages/Reports.jsx'
import Profit from './pages/Profit.jsx'
import Users from './pages/Users.jsx'
import Settings from './pages/Settings.jsx'

function ProtectedRoute({ children }) {
  const { user } = useAuth()
  return user ? children : <Navigate to="/login" replace />
}

function AdminRoute({ children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/" replace />
  return children
}

function DataEntryRoute({ children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'data_entry') return <Navigate to="/global-stock" replace />
  return children
}

function IndexRedirect() {
  const { user } = useAuth()
  return user?.role === 'data_entry' ? <Navigate to="/global-stock" replace /> : <Dashboard />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route index element={<IndexRedirect />} />
        <Route path="items"       element={<DataEntryRoute><Items /></DataEntryRoute>} />
        <Route path="categories"  element={<DataEntryRoute><Categories /></DataEntryRoute>} />
        <Route path="makers"      element={<DataEntryRoute><Makers /></DataEntryRoute>} />
        <Route path="stock"       element={<DataEntryRoute><Stock /></DataEntryRoute>} />
        <Route path="global-stock" element={<GlobalStock />} />
        <Route path="shipments"   element={<DataEntryRoute><Shipments /></DataEntryRoute>} />
        <Route path="reports"     element={<DataEntryRoute><Reports /></DataEntryRoute>} />
        <Route path="profit"      element={<DataEntryRoute><Profit /></DataEntryRoute>} />
        <Route path="users" element={<AdminRoute><Users /></AdminRoute>} />
        <Route path="settings" element={<AdminRoute><Settings /></AdminRoute>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
