package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"doctor-appointments/pkg/database"
	"doctor-appointments/pkg/handlers"
)

func spaHandler(staticPath string, indexPath string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if strings.HasPrefix(r.URL.Path, "/api/") {
			http.NotFound(w, r)
			return
		}
		path := filepath.Join(staticPath, r.URL.Path)
		_, err := os.Stat(path)
		if os.IsNotExist(err) || os.IsPermission(err) {
			http.ServeFile(w, r, filepath.Join(staticPath, indexPath))
			return
		} else if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		http.FileServer(http.Dir(staticPath)).ServeHTTP(w, r)
	}
}

func main() {
	database.InitDB()

	// Публичные API
	http.HandleFunc("/api/doctors", handlers.DoctorsHandler)
	http.HandleFunc("/api/slots", handlers.GetSlotsHandler)
	http.HandleFunc("/api/appointments", handlers.APIAppointmentsHandler)
	http.HandleFunc("/api/appointments/create", handlers.CreateAppointmentHandler)
	http.HandleFunc("/api/appointments/delete", handlers.DeleteAppointmentHandler)
	http.HandleFunc("/api/appointment", handlers.GetPatientAppointmentHandler)
	http.HandleFunc("/api/doctor/login", handlers.DoctorLoginHandler)
	http.HandleFunc("/api/doctor/appointments", handlers.DoctorAppointmentsHandler)
	http.HandleFunc("/api/doctor/calendar", handlers.DoctorCalendarHandler)
	http.HandleFunc("/api/doctor/update-status", handlers.DoctorUpdateStatusHandler)
	http.HandleFunc("/api/doctor/recommendation", handlers.DoctorAddRecommendationHandler)

	// Админ API
	http.HandleFunc("/api/admin/login", handlers.AdminLoginHandler)
	http.HandleFunc("/api/admin/stats", handlers.AdminAuth(handlers.AdminStatsHandler))
	http.HandleFunc("/api/admin/doctors", handlers.AdminAuth(handlers.AdminDoctorsHandler))
	http.HandleFunc("/api/admin/doctors/add", handlers.AdminAuth(handlers.AdminAddDoctorHandler))
	http.HandleFunc("/api/admin/doctors/delete", handlers.AdminAuth(handlers.AdminDeleteDoctorHandler))
	http.HandleFunc("/api/admin/calendar", handlers.AdminAuth(handlers.AdminCalendarHandler))

	// React SPA
	http.HandleFunc("/", spaHandler("frontend/build", "index.html"))

	log.Println("Сервер запущен на http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}
