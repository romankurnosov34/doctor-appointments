package handlers

import (
	"database/sql"
	"encoding/json"
	"log"
	"net/http"
	"strconv"

	"doctor-appointments/pkg/database"
	"doctor-appointments/pkg/utils"

	"golang.org/x/crypto/bcrypt"
)

const adminUser = "admin"
const adminPass = "admin123"

func checkAdminAuth(r *http.Request) bool {
	user, pass, ok := r.BasicAuth()
	if !ok {
		return false
	}
	return user == adminUser && pass == adminPass
}

func AdminAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if !checkAdminAuth(r) {
			w.Header().Set("WWW-Authenticate", `Basic realm="Admin"`)
			http.Error(w, "Unauthorized", http.StatusUnauthorized)
			return
		}
		next(w, r)
	}
}

func AdminLoginHandler(w http.ResponseWriter, r *http.Request) {
	if !checkAdminAuth(r) {
		w.Header().Set("WWW-Authenticate", `Basic realm="Admin"`)
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}
	json.NewEncoder(w).Encode(map[string]bool{"success": true})
}

func AdminStatsHandler(w http.ResponseWriter, r *http.Request) {
	stats, err := database.GetStats()
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	json.NewEncoder(w).Encode(stats)
}

func AdminDoctorsHandler(w http.ResponseWriter, r *http.Request) {
	doctors, err := database.GetDoctors()
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	json.NewEncoder(w).Encode(doctors)
}

func AdminAddDoctorHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", 405)
		return
	}
	name := r.FormValue("name")
	specialty := r.FormValue("specialty")
	schedule := r.FormValue("schedule")
	email := r.FormValue("email")
	password := r.FormValue("password")

	err := database.AddDoctor(name, specialty, schedule, email, password)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	json.NewEncoder(w).Encode(map[string]string{"status": "added"})
}

func AdminDeleteDoctorHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", 405)
		return
	}
	id, _ := strconv.Atoi(r.FormValue("id"))
	err := database.DeleteDoctor(id)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	json.NewEncoder(w).Encode(map[string]string{"status": "deleted"})
}

func AdminCalendarHandler(w http.ResponseWriter, r *http.Request) {
	events, err := database.GetAdminCalendar()
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	json.NewEncoder(w).Encode(events)
}

func DoctorsHandler(w http.ResponseWriter, r *http.Request) {
	doctors, err := database.GetDoctors()
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(doctors)
}

func GetSlotsHandler(w http.ResponseWriter, r *http.Request) {
	doctorID, _ := strconv.Atoi(r.URL.Query().Get("doctor_id"))
	date := r.URL.Query().Get("date")

	if doctorID == 0 || date == "" {
		http.Error(w, "doctor_id and date required", 400)
		return
	}

	var schedule string
	err := database.DB.QueryRow("SELECT schedule FROM doctors WHERE id = ?", doctorID).Scan(&schedule)
	if err != nil {
		http.Error(w, "Doctor not found", 404)
		return
	}

	occupied, _ := database.GetOccupiedSlots(doctorID, date)
	slots, err := utils.GenerateSlots(schedule, occupied)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}

	json.NewEncoder(w).Encode(slots)
}

func APIAppointmentsHandler(w http.ResponseWriter, r *http.Request) {
	log.Printf("API /api/appointments called")

	sortBy := r.URL.Query().Get("sort")
	if sortBy == "" {
		sortBy = "date_asc"
	}

	appointments, err := database.GetAppointments(sortBy)
	if err != nil {
		log.Printf("ERROR getting appointments: %v", err)
		http.Error(w, err.Error(), 500)
		return
	}

	log.Printf("Returning %d appointments", len(appointments))
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(appointments)
}

func CreateAppointmentHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", 405)
		return
	}
	doctorID, _ := strconv.Atoi(r.FormValue("doctor_id"))
	patientName := r.FormValue("patient_name")
	phone := r.FormValue("phone")
	date := r.FormValue("date")
	timeStr := r.FormValue("time")

	var schedule string
	err := database.DB.QueryRow("SELECT schedule FROM doctors WHERE id = ?", doctorID).Scan(&schedule)
	if err != nil {
		http.Error(w, "Doctor not found", 404)
		return
	}

	if !utils.IsSlotValid(schedule, timeStr) {
		http.Error(w, "Invalid time slot", 400)
		return
	}

	err = database.CreateAppointment(doctorID, patientName, phone, date, timeStr)
	if err == sql.ErrNoRows {
		http.Error(w, "Time slot already occupied", 409)
		return
	}
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}

	// Получаем ID созданной записи
	var appointmentID int
	err = database.DB.QueryRow("SELECT id FROM appointments WHERE doctor_id = ? AND patient_name = ? AND date = ? AND time = ? ORDER BY id DESC LIMIT 1",
		doctorID, patientName, date, timeStr).Scan(&appointmentID)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":         "success",
		"appointment_id": appointmentID,
	})
}

func DeleteAppointmentHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", 405)
		return
	}
	id, _ := strconv.Atoi(r.FormValue("id"))
	err := database.DeleteAppointment(id)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"status": "deleted"})
}

// Doctor auth
func DoctorLoginHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", 405)
		return
	}

	email := r.FormValue("email")
	password := r.FormValue("password")

	doctor, err := database.GetDoctorByEmail(email)
	if err != nil {
		http.Error(w, "Invalid credentials", 401)
		return
	}

	err = bcrypt.CompareHashAndPassword([]byte(doctor.Password), []byte(password))
	if err != nil {
		http.Error(w, "Invalid credentials", 401)
		return
	}

	json.NewEncoder(w).Encode(map[string]interface{}{
		"success": true,
		"doctor": map[string]interface{}{
			"id":        doctor.ID,
			"name":      doctor.Name,
			"specialty": doctor.Specialty,
			"email":     doctor.Email,
		},
	})
}

func DoctorAppointmentsHandler(w http.ResponseWriter, r *http.Request) {
	doctorID, _ := strconv.Atoi(r.URL.Query().Get("doctor_id"))
	sortBy := r.URL.Query().Get("sort")
	if sortBy == "" {
		sortBy = "date_asc"
	}

	if doctorID == 0 {
		http.Error(w, "doctor_id required", 400)
		return
	}

	appointments, err := database.GetDoctorAppointments(doctorID, sortBy)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	json.NewEncoder(w).Encode(appointments)
}

func DoctorCalendarHandler(w http.ResponseWriter, r *http.Request) {
	doctorID, _ := strconv.Atoi(r.URL.Query().Get("doctor_id"))
	if doctorID == 0 {
		http.Error(w, "doctor_id required", 400)
		return
	}

	events, err := database.GetDoctorCalendar(doctorID)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	json.NewEncoder(w).Encode(events)
}

func DoctorUpdateStatusHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", 405)
		return
	}

	id, _ := strconv.Atoi(r.FormValue("id"))
	status := r.FormValue("status")

	if status != "accepted" && status != "rejected" {
		http.Error(w, "Invalid status", 400)
		return
	}

	err := database.UpdateAppointmentStatus(id, status)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	json.NewEncoder(w).Encode(map[string]string{"status": "updated"})
}

func DoctorAddRecommendationHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", 405)
		return
	}

	id, _ := strconv.Atoi(r.FormValue("id"))
	recommendation := r.FormValue("recommendation")

	err := database.UpdateRecommendation(id, recommendation)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}
	json.NewEncoder(w).Encode(map[string]string{"status": "updated"})
}

func GetPatientAppointmentHandler(w http.ResponseWriter, r *http.Request) {
	id, _ := strconv.Atoi(r.URL.Query().Get("id"))
	if id == 0 {
		http.Error(w, "id required", 400)
		return
	}

	appointment, err := database.GetAppointmentByID(id)
	if err != nil {
		http.Error(w, "Not found", 404)
		return
	}

	json.NewEncoder(w).Encode(appointment)
}
