import React, { useState, useEffect } from 'react';

function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    console.log('Fetching appointments...');
    fetch('/api/appointments')
      .then(r => {
        console.log('Response status:', r.status);
        if (!r.ok) throw new Error('Status: ' + r.status);
        return r.json();
      })
      .then(data => {
        console.log('Data received:', data);
        console.log('Type:', typeof data);
        console.log('Is array:', Array.isArray(data));
        if (Array.isArray(data)) {
          console.log('Length:', data.length);
        }
        setAppointments(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error:', err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="container"><h1>Загрузка...</h1></div>;
  if (error) return <div className="container"><h1>Ошибка: {error}</h1></div>;

  return (
    <div className="container">
      <h1>📋 Список записей</h1>
      <div className="card">
        <p>Всего записей: {appointments.length}</p>
        {appointments.length === 0 ? (
          <div>Нет записей</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Пациент</th>
                <th>Врач</th>
                <th>Дата</th>
                <th>Время</th>
                <th>Статус</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map(a => (
                <tr key={a.id}>
                  <td>{a.id}</td>
                  <td>{a.patient_name}</td>
                  <td>{a.doctor_name}</td>
                  <td>{a.date}</td>
                  <td>{a.time}</td>
                  <td>{a.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default Appointments;