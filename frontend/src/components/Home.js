import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function Home() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [appointmentId, setAppointmentId] = useState(null);

  useEffect(() => {
    fetch('/api/doctors').then(r => r.json()).then(setDoctors);
  }, []);

  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      fetch(`/api/slots?doctor_id=${selectedDoctor.id}&date=${selectedDate}`)
        .then(r => r.json())
        .then(setSlots);
    }
  }, [selectedDoctor, selectedDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDoctor || !selectedTime) {
      setError('Выберите врача, дату и время!');
      return;
    }
    setError('');
    const formData = new FormData(e.target);
    formData.append('doctor_id', selectedDoctor.id);
    formData.append('date', selectedDate);
    formData.append('time', selectedTime);

    const response = await fetch('/api/appointments/create', {
      method: 'POST',
      body: formData
    });

    if (response.status === 409) {
      setError('Это время уже занято!');
      return;
    }

    if (!response.ok) {
      const errorText = await response.text();
      setError('Ошибка: ' + errorText);
      return;
    }

    const data = await response.json();
    console.log('Created appointment:', data); // Для отладки
    
    if (data.appointment_id) {
      setAppointmentId(data.appointment_id);
      setSuccess(true);
      e.target.reset();
      setSelectedDoctor(null);
      setSelectedDate('');
      setSelectedTime('');
      setSlots([]);
    } else {
      setError('Ошибка: сервер не вернул ID записи');
    }
};

  return (
    <div className="container">
      <h1>🏥 Система записи к врачу</h1>
      
      {success && (
        <div className="card" style={{background: '#d4edda', marginBottom: '20px', textAlign: 'center'}}>
          <h2 style={{color: '#155724', marginBottom: '10px'}}>✅ Запись успешно создана!</h2>
          <p style={{color: '#155724', marginBottom: '15px'}}>Ваша заявка ожидает подтверждения врача</p>
          <button className="btn" style={{width: 'auto'}} onClick={() => navigate(`/patient/${appointmentId}`)}>
            📋 Посмотреть мою запись
          </button>
        </div>
      )}

      <div className="grid">
        <div className="card">
          <h2>👨‍⚕️ Выберите врача</h2>
          {doctors.map(d => (
            <div 
              key={d.id} 
              className={`doctor-item ${selectedDoctor?.id === d.id ? 'selected' : ''}`}
              onClick={() => { setSelectedDoctor(d); setSelectedTime(''); }}
            >
              <div className="doctor-name">{d.name}</div>
              <div className="doctor-spec">🏥 {d.specialty}</div>
              <div className="doctor-schedule">🕐 {d.schedule}</div>
            </div>
          ))}
        </div>
        
        <div className="card">
          <h2>📝 Запись на прием</h2>
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Выбранный врач</label>
              <input type="text" value={selectedDoctor?.name || ''} readOnly placeholder="Выберите врача" />
            </div>
            
            <div className="form-group">
              <label>Дата приема</label>
              <input type="date" value={selectedDate} onChange={e => { setSelectedDate(e.target.value); setSelectedTime(''); }} required min={new Date().toISOString().split('T')[0]} />
            </div>

            {selectedDoctor && selectedDate && (
              <div className="form-group">
                <label>Доступное время</label>
                <div className="slots-grid">
                  {slots.map(s => (
                    <button
                      key={s.time}
                      type="button"
                      className={`slot-btn ${s.occupied ? 'occupied' : ''} ${selectedTime === s.time ? 'selected' : ''}`}
                      disabled={s.occupied}
                      onClick={() => setSelectedTime(s.time)}
                    >
                      {s.time}
                    </button>
                  ))}
                </div>
                <input type="hidden" name="time" value={selectedTime} />
              </div>
            )}
            
            <div className="form-group">
              <label>Ваше ФИО</label>
              <input type="text" name="patient_name" required placeholder="Иванов Иван Иванович" />
            </div>
            
            <div className="form-group">
              <label>Телефон</label>
              <input type="tel" name="phone" required placeholder="+7 (999) 123-45-67" />
            </div>
            
            <button type="submit" className="btn" disabled={!selectedTime}>Записаться на прием</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Home;