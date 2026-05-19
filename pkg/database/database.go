package database

import (
	"database/sql"
	"log"
	"sync"

	"doctor-appointments/pkg/models"

	_ "github.com/mattn/go-sqlite3"
	"golang.org/x/crypto/bcrypt"
)

var DB *sql.DB
var mu sync.RWMutex

func InitDB() {
	var err error
	DB, err = sql.Open("sqlite3", "./clinic.db")
	if err != nil {
		log.Fatal(err)
	}

	schema := `
	CREATE TABLE IF NOT EXISTS doctors (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		name TEXT,
		specialty TEXT,
		schedule TEXT,
		email TEXT UNIQUE,
		password TEXT
	);
	CREATE TABLE IF NOT EXISTS appointments (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		doctor_id INTEGER,
		patient_name TEXT,
		phone TEXT,
		date TEXT,
		time TEXT,
		status TEXT DEFAULT 'pending',
		recommendation TEXT DEFAULT '',
		created_at DATETIME DEFAULT CURRENT_TIMESTAMP
	);
	`
	_, err = DB.Exec(schema)
	if err != nil {
		log.Fatal(err)
	}

	// Проверяем, есть ли уже врачи
	var count int
	DB.QueryRow("SELECT COUNT(*) FROM doctors").Scan(&count)
	if count == 0 {
		doctors := []struct {
			name, specialty, schedule, email, password string
		}{
			{"Иванов А.А.", "Терапевт", "09:00-18:00", "ivanov@clinic.ru", "doc123"},
			{"Петрова М.В.", "Кардиолог", "10:00-16:00", "petrova@clinic.ru", "doc123"},
			{"Сидоров К.Д.", "Невролог", "09:00-17:00", "sidorov@clinic.ru", "doc123"},
			{"Козлова Е.С.", "Педиатр", "08:00-15:00", "kozlova@clinic.ru", "doc123"},
		}

		for _, d := range doctors {
			hash, _ := bcrypt.GenerateFromPassword([]byte(d.password), bcrypt.DefaultCost)
			DB.Exec("INSERT INTO doctors (name, specialty, schedule, email, password) VALUES (?, ?, ?, ?, ?)",
				d.name, d.specialty, d.schedule, d.email, string(hash))
		}
		log.Println("Тестовые врачи добавлены")
	}

	log.Println("База данных инициализирована")
}

func GetDoctors() ([]models.Doctor, error) {
	mu.RLock()
	defer mu.RUnlock()

	rows, err := DB.Query("SELECT id, name, specialty, schedule, email FROM doctors")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var doctors []models.Doctor
	for rows.Next() {
		var d models.Doctor
		rows.Scan(&d.ID, &d.Name, &d.Specialty, &d.Schedule, &d.Email)
		doctors = append(doctors, d)
	}
	return doctors, nil
}

func GetDoctorByEmail(email string) (models.Doctor, error) {
	mu.RLock()
	defer mu.RUnlock()

	var d models.Doctor
	err := DB.QueryRow("SELECT id, name, specialty, schedule, email, password FROM doctors WHERE email = ?", email).
		Scan(&d.ID, &d.Name, &d.Specialty, &d.Schedule, &d.Email, &d.Password)
	return d, err
}

func AddDoctor(name, specialty, schedule, email, password string) error {
	mu.Lock()
	defer mu.Unlock()

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}

	_, err = DB.Exec("INSERT INTO doctors (name, specialty, schedule, email, password) VALUES (?, ?, ?, ?, ?)",
		name, specialty, schedule, email, string(hash))
	return err
}

func DeleteDoctor(id int) error {
	mu.Lock()
	defer mu.Unlock()
	_, err := DB.Exec("DELETE FROM doctors WHERE id = ?", id)
	return err
}

func GetStats() (map[string]interface{}, error) {
	mu.RLock()
	defer mu.RUnlock()

	var totalDoctors, totalAppointments int
	DB.QueryRow("SELECT COUNT(*) FROM doctors").Scan(&totalDoctors)
	DB.QueryRow("SELECT COUNT(*) FROM appointments").Scan(&totalAppointments)

	return map[string]interface{}{
		"total_doctors":      totalDoctors,
		"total_appointments": totalAppointments,
	}, nil
}

func GetAppointments(sortBy string) ([]models.Appointment, error) {
	mu.RLock()
	defer mu.RUnlock()

	orderBy := "a.date ASC, a.time ASC"
	switch sortBy {
	case "date_desc":
		orderBy = "a.date DESC, a.time DESC"
	case "status":
		orderBy = "a.status, a.date, a.time"
	case "patient":
		orderBy = "a.patient_name"
	case "doctor":
		orderBy = "d.name"
	}

	query := `
		SELECT a.id, a.doctor_id, d.name, a.patient_name, a.phone, a.date, a.time, a.status, a.recommendation, a.created_at 
		FROM appointments a 
		JOIN doctors d ON a.doctor_id = d.id 
		ORDER BY ` + orderBy

	rows, err := DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var appointments []models.Appointment
	for rows.Next() {
		var a models.Appointment
		err := rows.Scan(&a.ID, &a.DoctorID, &a.DoctorName, &a.PatientName, &a.Phone, &a.Date, &a.Time, &a.Status, &a.Recommendation, &a.CreatedAt)
		if err != nil {
			log.Printf("SCAN ERROR: %v", err)
			continue
		}
		appointments = append(appointments, a)
	}

	log.Printf("GetAppointments: found %d records", len(appointments))
	return appointments, nil
}

func GetDoctorAppointments(doctorID int, sortBy string) ([]models.Appointment, error) {
	mu.RLock()
	defer mu.RUnlock()

	orderBy := "a.date, a.time"
	switch sortBy {
	case "date_asc":
		orderBy = "a.date ASC, a.time ASC"
	case "date_desc":
		orderBy = "a.date DESC, a.time DESC"
	case "status":
		orderBy = "a.status, a.date, a.time"
	case "patient":
		orderBy = "a.patient_name"
	}

	query := `
		SELECT a.id, a.doctor_id, d.name, a.patient_name, a.phone, a.date, a.time, a.status, a.recommendation, a.created_at 
		FROM appointments a 
		JOIN doctors d ON a.doctor_id = d.id 
		WHERE a.doctor_id = ?
		ORDER BY ` + orderBy

	rows, err := DB.Query(query, doctorID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var appointments []models.Appointment
	for rows.Next() {
		var a models.Appointment
		rows.Scan(&a.ID, &a.DoctorID, &a.DoctorName, &a.PatientName, &a.Phone, &a.Date, &a.Time, &a.Status, &a.Recommendation, &a.CreatedAt)
		appointments = append(appointments, a)
	}
	return appointments, nil
}

func GetDoctorCalendar(doctorID int) ([]models.CalendarEvent, error) {
	mu.RLock()
	defer mu.RUnlock()

	rows, err := DB.Query(`
		SELECT a.id, a.patient_name, a.date, a.time, a.status 
		FROM appointments a 
		WHERE a.doctor_id = ? 
		ORDER BY a.date, a.time`, doctorID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []models.CalendarEvent
	for rows.Next() {
		var e models.CalendarEvent
		var status string
		rows.Scan(&e.ID, &e.Title, &e.Date, &e.Time, &status)
		e.Status = status
		e.PatientName = e.Title
		e.Title = "Прием: " + e.Title

		switch status {
		case "pending":
			e.Color = "#ffc107"
		case "accepted":
			e.Color = "#28a745"
		case "rejected":
			e.Color = "#dc3545"
		}
		events = append(events, e)
	}
	return events, nil
}

func GetAdminCalendar() ([]models.CalendarEvent, error) {
	mu.RLock()
	defer mu.RUnlock()

	rows, err := DB.Query(`
		SELECT a.id, d.name, a.patient_name, a.date, a.time, a.status 
		FROM appointments a 
		JOIN doctors d ON a.doctor_id = d.id 
		WHERE a.status != 'rejected'
		ORDER BY a.date, a.time`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var events []models.CalendarEvent
	for rows.Next() {
		var e models.CalendarEvent
		var status string
		rows.Scan(&e.ID, &e.DoctorName, &e.PatientName, &e.Date, &e.Time, &status)
		e.Status = status
		e.Title = e.DoctorName + " → " + e.PatientName

		switch status {
		case "pending":
			e.Color = "#ffc107"
		case "accepted":
			e.Color = "#28a745"
		}
		events = append(events, e)
	}
	return events, nil
}

func CreateAppointment(doctorID int, patientName, phone, date, timeStr string) error {
	mu.Lock()
	defer mu.Unlock()

	var exists int
	err := DB.QueryRow("SELECT COUNT(*) FROM appointments WHERE doctor_id = ? AND date = ? AND time = ? AND status != 'rejected'",
		doctorID, date, timeStr).Scan(&exists)
	if err != nil {
		return err
	}
	if exists > 0 {
		return sql.ErrNoRows
	}

	_, err = DB.Exec(
		"INSERT INTO appointments (doctor_id, patient_name, phone, date, time, status) VALUES (?, ?, ?, ?, ?, 'pending')",
		doctorID, patientName, phone, date, timeStr,
	)
	return err
}

func UpdateAppointmentStatus(id int, status string) error {
	mu.Lock()
	defer mu.Unlock()
	_, err := DB.Exec("UPDATE appointments SET status = ? WHERE id = ?", status, id)
	return err
}

func UpdateRecommendation(id int, recommendation string) error {
	mu.Lock()
	defer mu.Unlock()
	_, err := DB.Exec("UPDATE appointments SET recommendation = ? WHERE id = ?", recommendation, id)
	return err
}

func GetAppointmentByID(id int) (models.Appointment, error) {
	mu.RLock()
	defer mu.RUnlock()

	var a models.Appointment
	err := DB.QueryRow(`
		SELECT a.id, a.doctor_id, d.name, a.patient_name, a.phone, a.date, a.time, a.status, a.recommendation, a.created_at 
		FROM appointments a 
		JOIN doctors d ON a.doctor_id = d.id 
		WHERE a.id = ?`, id).Scan(
		&a.ID, &a.DoctorID, &a.DoctorName, &a.PatientName, &a.Phone, &a.Date, &a.Time, &a.Status, &a.Recommendation, &a.CreatedAt)
	return a, err
}

func DeleteAppointment(id int) error {
	mu.Lock()
	defer mu.Unlock()
	_, err := DB.Exec("DELETE FROM appointments WHERE id = ?", id)
	return err
}

func GetOccupiedSlots(doctorID int, date string) ([]string, error) {
	mu.RLock()
	defer mu.RUnlock()

	rows, err := DB.Query("SELECT time FROM appointments WHERE doctor_id = ? AND date = ? AND status != 'rejected'",
		doctorID, date)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var slots []string
	for rows.Next() {
		var t string
		rows.Scan(&t)
		slots = append(slots, t)
	}
	return slots, nil
}
