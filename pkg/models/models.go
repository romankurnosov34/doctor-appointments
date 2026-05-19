package models

import "time"

type Doctor struct {
	ID        int    `json:"id"`
	Name      string `json:"name"`
	Specialty string `json:"specialty"`
	Schedule  string `json:"schedule"`
	Email     string `json:"email"`
	Password  string `json:"-"`
}

type Appointment struct {
	ID             int       `json:"id"`
	DoctorID       int       `json:"doctor_id"`
	DoctorName     string    `json:"doctor_name"`
	PatientName    string    `json:"patient_name"`
	Phone          string    `json:"phone"`
	Date           string    `json:"date"`
	Time           string    `json:"time"`
	Status         string    `json:"status"`
	Recommendation string    `json:"recommendation"`
	CreatedAt      time.Time `json:"created_at"`
}

type TimeSlot struct {
	Time     string `json:"time"`
	Occupied bool   `json:"occupied"`
}

type DoctorLogin struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type CalendarEvent struct {
	ID          int    `json:"id"`
	Title       string `json:"title"`
	Date        string `json:"date"`
	Time        string `json:"time"`
	Status      string `json:"status"`
	Color       string `json:"color"`
	PatientName string `json:"patient_name,omitempty"`
	DoctorName  string `json:"doctor_name,omitempty"`
}
