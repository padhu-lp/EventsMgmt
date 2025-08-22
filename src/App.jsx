import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing'
import WeddingDetails from './pages/WeddingDetails'
import RSVP from './pages/RSVP'
import SpecialRequests from './pages/SpecialRequests'
import PhotoUpload from './pages/PhotoUpload'
import AdminDashboard from './pages/AdminDashboard'
import AdminLogin from './pages/AdminLogin'
import AdminDashboardNew from './pages/AdminDashboardNew'
import WeddingSetup from './pages/WeddingSetup'
import GuestManagement from './pages/GuestManagement'
import GuestLogin from './pages/GuestLogin'
import ManageResponses from './pages/ManageResponses'
import './App.css'

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/wedding/:weddingId" element={<WeddingDetails />} />
          <Route path="/wedding/:weddingId/rsvp" element={<RSVP />} />
          <Route path="/wedding/:weddingId/requests" element={<SpecialRequests />} />
          <Route path="/wedding/:weddingId/photos" element={<PhotoUpload />} />
          <Route path="/wedding/:weddingId/admin" element={<AdminDashboard />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboardNew />} />
          <Route path="/admin/setup" element={<WeddingSetup />} />
          <Route path="/admin/guests" element={<GuestManagement />} />
          <Route path="/admin/manage/:weddingId" element={<ManageResponses />} />
          <Route path="/guest/login" element={<GuestLogin />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App