import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing'
import WeddingDetails from './pages/WeddingDetails'
import RSVP from './pages/RSVP'
import './App.css'

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/wedding/:weddingId" element={<WeddingDetails />} />
          <Route path="/wedding/:weddingId/rsvp" element={<RSVP />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App