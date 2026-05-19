import React, { useState, useEffect } from 'react';
import Calendar from './Calendar';

function Admin() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [credentials, setCredentials] = useState({ user: '', pass: '' });
  const [stats, setStats] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [newDoctor, setNewDoctor] = useState({ name: '', specialty: '', schedule: '', email: '', password: '' });
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [showCalendar, setShowCalendar] = useState(false);
  const [error, setError] = useState('');

  const authHeaders = () => ({
    'Authorization': 'Basic ' + btoa(`${credentials.user}:${credentials.pass}`)
  });

  const login = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/login', { headers: authHeaders() });
    if (res.ok) {
      setLoggedIn(true);
      setError('');
      loadData();
    } else {
      setError('Неверный логин или пароль');
    }
  };

  const loadData = () => {
    fetch('/api/admin/stats', { headers: authHeaders() }).then(r => r.json()).then(setStats);
    fetch('/api/admin/doctors', { headers: authHeaders() }).then(r => r.json()).then(setDoctors);
    loadCalendar();
  };

  const loadCalendar = () => {
    fetch('/api/admin/calendar', { headers: authHeaders() })
      .then(r => r.json())
      .then(setCalendarEvents);
  };

  const addDoctor = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.entries(newDoctor).forEach(([k, v]) => formData.append(k, v));
    await fetch('/api/admin/doctors/add', { method: 'POST', headers: authHeaders(), body: formData });
    setNewDoctor({ name: '', specialty: '', schedule: '', email: '', password: '' });
    loadData();
  };

  const deleteDoctor = (id) => {
    if (!window.confirm('Удалить врача? Все его заявки будут удалены!')) return;
    const formData = new FormData();
    formData.append('id', id);
    fetch('/api/admin/doctors/delete', { method: 'POST', headers: authHeaders(), body: formData }).then(loadData);
  };

  if (!loggedIn) {
    return (
      <div className="container">
        <h1>🔐 Вход в админ-панель</h1>
        <div className="card login-form">
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={login}>
            <div className="form-group">
              <label>Логин</label>
              <input value={credentials.user} onChange={e => setCredentials({...credentials, user: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Пароль</label>
              <input type="password" value={credentials.pass} onChange={e => setCredentials({...credentials, pass: e.target.value})} required />
            </div>
            <button type="submit" className="btn">Войти</button>
          </form>
          <p style={{marginTop: '15px', color: '#666', textAlign: 'center'}}>Логин: admin | Пароль: admin123</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>⚙️ Админ-панель</h1>
      
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{stats.total_doctors}</div>
            <div className="stat-label">Врачей</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{stats.total_appointments}</div>
            <div className="stat-label">Записей</div>
          </div>
        </div>
      )}

      <div style={{textAlign: 'center', marginBottom: '20px'}}>
        <button className="btn" style={{width: 'auto', marginRight: '10px'}} onClick={() => setShowCalendar(false)}>👨‍⚕️ Управление</button>
        <button className="btn" style={{width: 'auto'}} onClick={() => setShowCalendar(true)}>📅 Календарь</button>
      </div>

      {showCalendar ? (
        <div className="card">
          <h2>📅 Календарь приемов</h2>
          <Calendar events={calendarEvents} />
        </div>
      ) : (
        <div className="grid">
          <div className="card">
            <h2>➕ Добавить врача</h2>
            <form onSubmit={addDoctor}>
              <div className="form-group">
                <label>ФИО</label>
                <input value={newDoctor.name} onChange={e => setNewDoctor({...newDoctor, name: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>Специальность</label>
                <input value={newDoctor.specialty} onChange={e => setNewDoctor({...newDoctor, specialty: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>График работы</label>
                <input value={newDoctor.schedule} onChange={e => setNewDoctor({...newDoctor, schedule: e.target.value})} required placeholder="09:00-18:00" />
                <small>Формат: ЧЧ:ММ-ЧЧ:ММ</small>
              </div>
              <div className="form-group">
                <label>Email (логин для врача)</label>
                <input type="email" value={newDoctor.email} onChange={e => setNewDoctor({...newDoctor, email: e.target.value})} required placeholder="doctor@clinic.ru" />
              </div>
              <div className="form-group">
                <label>Пароль для врача</label>
                <input type="text" value={newDoctor.password} onChange={e => setNewDoctor({...newDoctor, password: e.target.value})} required placeholder="минимум 6 символов" />
              </div>
              <button type="submit" className="btn btn-success">Добавить врача</button>
            </form>
          </div>

          <div className="card">
            <h2>👨‍⚕️ Список врачей</h2>
            {doctors.map(d => (
              <div key={d.id} className="doctor-item">
                <div className="doctor-name">{d.name}</div>
                <div className="doctor-spec">{d.specialty}</div>
                <div className="doctor-schedule">🕐 {d.schedule}</div>
                <div style={{color: '#667eea', fontSize: '0.9em', marginTop: '5px'}}>📧 {d.email}</div>
                <button className="btn btn-danger" style={{marginTop: '10px', width: 'auto', padding: '8px 20px'}} onClick={() => deleteDoctor(d.id)}>Удалить</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;