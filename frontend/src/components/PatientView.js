import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

function PatientView() {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);

useEffect(() => {
    console.log('Loading appointment ID:', id); // Для отладки
    fetch(`/api/appointment?id=${id}`)
      .then(r => {
        if (!r.ok) throw new Error('Not found');
        return r.json();
      })
      .then(data => {
        console.log('Loaded appointment:', data); // Для отладки
        setAppointment(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Error:', err);
        setLoading(false);
      });
  }, [id]);

  if (loading) return <div className="container"><h1>Загрузка...</h1></div>;

  if (!appointment) return <div className="container"><h1>Запись не найдена</h1></div>;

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
      case 'pending': return '⏳ Ожидание подтверждения врача';
      case 'accepted': return '✅ Прием подтвержден';
      case 'rejected': return '❌ Прием отменен';
      default: return status;
    }
  };

  return (
    <div className="container">
      <h1>📋 Информация о записи</h1>
      
      <div className="card" style={{maxWidth: '600px', margin: '0 auto'}}>
        <div style={{textAlign: 'center', marginBottom: '20px'}}>
          <span className="badge" style={{background: getStatusColor(appointment.status), fontSize: '1.1em', padding: '8px 20px'}}>
            {getStatusText(appointment.status)}
          </span>
        </div>

        <div className="form-group">
          <label>Номер записи</label>
          <input type="text" value={`#${appointment.id}`} readOnly />
        </div>

        <div className="form-group">
          <label>Пациент</label>
          <input type="text" value={appointment.patient_name} readOnly />
        </div>

        <div className="form-group">
          <label>Врач</label>
          <input type="text" value={appointment.doctor_name} readOnly />
        </div>

        <div className="form-group">
          <label>Дата и время</label>
          <input type="text" value={`${appointment.date} в ${appointment.time}`} readOnly />
        </div>

        <div className="form-group">
          <label>Телефон</label>
          <input type="text" value={appointment.phone} readOnly />
        </div>

        {appointment.status === 'accepted' && appointment.recommendation && (
          <div className="form-group">
            <label>📝 Рекомендации врача</label>
            <div style={{background: '#f8f9fa', padding: '15px', borderRadius: '8px', borderLeft: '4px solid #28a745', whiteSpace: 'pre-wrap'}}>
              {appointment.recommendation}
            </div>
          </div>
        )}

        {appointment.status === 'accepted' && !appointment.recommendation && (
          <div className="form-group">
            <label>📝 Рекомендации врача</label>
            <div style={{background: '#fff3cd', padding: '15px', borderRadius: '8px', color: '#856404'}}>
              Врач пока не добавил рекомендаций
            </div>
          </div>
        )}

        {appointment.status === 'pending' && (
          <div style={{background: '#fff3cd', padding: '15px', borderRadius: '8px', textAlign: 'center', color: '#856404'}}>
            ⏳ Пожалуйста, ожидайте подтверждения приема врачом
          </div>
        )}

        {appointment.status === 'rejected' && (
          <div style={{background: '#f8d7da', padding: '15px', borderRadius: '8px', textAlign: 'center', color: '#721c24'}}>
            ❌ К сожалению, врач отменил прием. Пожалуйста, запишитесь на другое время
          </div>
        )}
      </div>
    </div>
  );
}

export default PatientView;