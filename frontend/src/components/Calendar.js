import React, { useState, useEffect } from 'react';

function Calendar({ events, onEventClick, title }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarDays, setCalendarDays] = useState([]);

  useEffect(() => {
    generateCalendar();
  }, [currentDate]);

  const generateCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay() + 1);
    
    const days = [];
    const day = new Date(startDate);
    
    for (let i = 0; i < 42; i++) {
      days.push(new Date(day));
      day.setDate(day.getDate() + 1);
    }
    
    setCalendarDays(days);
  };

  const getEventsForDay = (date) => {
    const dateStr = date.toISOString().split('T')[0];
    return events.filter(e => e.date === dateStr);
  };

  const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

  const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <button className="btn" style={{width: 'auto'}} onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))}>←</button>
        <h3>{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h3>
        <button className="btn" style={{width: 'auto'}} onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))}>→</button>
      </div>
      
      <div className="calendar-grid">
        {weekDays.map(d => <div key={d} className="calendar-weekday">{d}</div>)}
        {calendarDays.map((day, idx) => {
          const dayEvents = getEventsForDay(day);
          const isCurrentMonth = day.getMonth() === currentDate.getMonth();
          
          return (
            <div 
              key={idx} 
              className={`calendar-day ${!isCurrentMonth ? 'other-month' : ''} ${dayEvents.length > 0 ? 'has-events' : ''}`}
            >
              <div className="day-number">{day.getDate()}</div>
              <div className="day-events">
                {dayEvents.map((e, i) => (
                  <div 
                    key={i} 
                    className="calendar-event"
                    style={{background: e.color}}
                    onClick={() => onEventClick && onEventClick(e)}
                  >
                    {e.time} {e.title}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Calendar;