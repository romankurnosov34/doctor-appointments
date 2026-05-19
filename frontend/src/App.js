import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Home from './components/Home';
import Appointments from './components/Appointments';
import Admin from './components/Admin';
import Doctor from './components/Doctor';
import PatientView from './components/PatientView';
import './App.css';

function App() {
  return (
    <Router>
      <div className="app">
        <nav className="navbar">
          <Link to="/" className="nav-link">🏥 Главная</Link>
          <Link to="/appointments" className="nav-link">📋 Записи</Link>
          <Link to="/doctor" className="nav-link">👨‍⚕️ Врач</Link>
          <Link to="/admin" className="nav-link">🔐 Админ</Link>
        </nav>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/appointments" element={<Appointments />} />
          <Route path="/doctor" element={<Doctor />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/patient/:id" element={<PatientView />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;