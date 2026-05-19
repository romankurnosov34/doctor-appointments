import React, { useState, useEffect } from 'react';
import Calendar from './Calendar';

function Doctor() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [calendarEvents, setCalendarEvents] = useState([]);
  const [sortBy, setSortBy] = useState('date_asc');
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [recommendation, setRecommendation] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [error, setError] = useState('');

  const loadAppointments = (docId, sort) => {
    fetch(`/api/doctor/appointments?doctor_id=${docId}&sort=${sort}`)
      .then(r => r.json())
      .then(setAppointments);
  };

  const loadCalendar = (docId) => {
    fetch(`/api/doctor/calendar?doctor_id=${docId}`)
      .then(r => r.json())
      .then(setCalendarEvents);
  };

  const login = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('email', credentials.email);
    formData.append('password', credentials.password);

    const res = await fetch('/api/doctor/login', { method: 'POST', body: formData });
    const data = await res.json();

    if (data.success) {
      setDoctor(data.doctor);
      setLoggedIn(true);
      setError('');
      loadAppointments(data.doctor.id, sortBy);
      loadCalendar(data.doctor.id);
    } else {
      setError('Неверный email или пароль');
    }
  };

  const updateStatus = (id, status) => {
    const formData = new FormData();
    formData.append('id', id);
    formData.append('status', status);
    fetch('/api/doctor/update-status', { method: 'POST', body: formData })
      .then(() => {
        loadAppointments(doctor.id, sortBy);
        loadCalendar(doctor.id);
      });
  };

  const saveRecommendation = (id) => {
    const formData = new FormData();
    formData.append('id', id);
    formData.append('recommendation', recommendation);
    fetch('/api/doctor/recommendation', { method: 'POST', body: formData })
      .then(() => {
        loadAppointments(doctor.id, sortBy);
        setSelectedAppointment(null);
        setRecommendation('');
      });
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'pending': return '#ffc107';
      case 'accepted': return '#28a745';
      case 'rejected': return '#dc3545';
      default: return '#666';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'pending': return '⏳ Ожидание';
      case 'accepted': return '✅ Принято';
      case 'rejected': return '❌ Отменено';
      default: return status;
    }
  };

  if (!loggedIn) {
    return (
      <div className="container">
        <h1>👨‍⚕️ Кабинет врача</h1>
        <div className="card login-form">
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={login}>
            <div className="form-group">
              <label>Email (логин)</label>
              <input type="email" value={credentials.email} onChange={e => setCredentials({...credentials, email: e.target.value})} required placeholder="doctor@clinic.ru" />
            </div>
            <div className="form-group">
              <label>Пароль</label>
              <input type="password" value={credentials.password} onChange={e => setCredentials({...credentials, password: e.target.value})} required />
            </div>
            <button type="submit" className="btn">Войти</button>
          </form>
          <p style={{marginTop: '15px', color: '#666', textAlign: 'center'}}>
            Тестовые аккаунты:<br/>
            ivanov@clinic.ru / doc123<br/>
            petrova@clinic.ru / doc123
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>👨‍⚕️ {doctor.name} — {doctor.specialty}</h1>
      
      <div style={{textAlign: 'center', marginBottom: '20px'}}>
        <button className="btn" style={{width: 'auto', marginRight: '10px'}} onClick={() => setShowCalendar(false)}>📋 Список заявок</button>
        <button className="btn" style={{width: 'auto'}} onClick={() => setShowCalendar(true)}>📅 Календарь</button>
      </div>

      {showCalendar ? (
        <div className="card">
          <h2>📅 Календарь приемов</h2>
          <Calendar events={calendarEvents} onEventClick={(e) => {
            const app = appointments.find(a => a.id === e.id);
            if (app) setSelectedAppointment(app);
          }} />
        </div>
      ) : (
        <>
          <div className="card">
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <h2>📋 Заявки на прием</h2>
              <select value={sortBy} onChange={e => { setSortBy(e.target.value); loadAppointments(doctor.id, e.target.value); }} className="sort-select">
                <option value="date_asc">📅 Дата ↑</option>
                <option value="date_desc">📅 Дата ↓</option>
                <option value="status">📊 По статусу</option>
                <option value="patient">👤 По пациенту</option>
              </select>
            </div>
            
            {appointments.length === 0 ? (
              <div className="empty">Заявок пока нет</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Пациент</th>
                    <th>Телефон</th>
                    <th>Дата</th>
                    <th>Время</th>
                    <th>Статус</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map(a => (
                    <tr key={a.id} className={selectedAppointment?.id === a.id ? 'selected-row' : ''}>
                      <td>{a.patient_name}</td>
                      <td>{a.phone}</td>
                      <td>{a.date}</td>
                      <td>{a.time}</td>
                      <td>
                        <span className="badge" style={{background: getStatusColor(a.status)}}>
                          {getStatusText(a.status)}
                        </span>
                      </td>
                      <td>
                        {a.status === 'pending' && (
                          <>
                            <button className="btn btn-success" style={{width: 'auto', padding: '5px 15px', marginRight: '5px'}} onClick={() => updateStatus(a.id, 'accepted')}>Принять</button>
                            <button className="btn btn-danger" style={{width: 'auto', padding: '5px 15px'}} onClick={() => updateStatus(a.id, 'rejected')}>Отменить</button>
                          </>
                        )}
                        {a.status === 'accepted' && (
                          <button className="btn" style={{width: 'auto', padding: '5px 15px'}} onClick={() => { setSelectedAppointment(a); setRecommendation(a.recommendation || ''); }}>📝 Рекомендация</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {selectedAppointment && (
            <div className="card" style={{marginTop: '20px'}}>
              <h3>📝 Рекомендация для {selectedAppointment.patient_name}</h3>
              <div className="form-group">
                <label>Прием: {selectedAppointment.date} в {selectedAppointment.time}</label>
                <textarea 
                  value={recommendation} 
                  onChange={e => setRecommendation(e.target.value)}
                  placeholder="Введите рекомендации по лечению..."
                  rows="4"
                  style={{width: '100%', padding: '12px', border: '2px solid #e0e0e0', borderRadius: '8px', fontSize: '1em', resize: 'vertical'}}
                />
              </div>
              <div style={{display: 'flex', gap: '10px'}}>
                <button className="btn btn-success" style={{width: 'auto'}} onClick={() => saveRecommendation(selectedAppointment.id)}>💾 Сохранить</button>
                <button className="btn btn-danger" style={{width: 'auto'}} onClick={() => { setSelectedAppointment(null); setRecommendation(''); }}>Отмена</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Doctor;