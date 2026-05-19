package utils

import (
	"fmt"
	"strings"
	"time"
)

// ParseSchedule парсит "09:00-18:00" в часы
func ParseSchedule(schedule string) (start, end time.Time, err error) {
	parts := strings.Split(schedule, "-")
	if len(parts) != 2 {
		return time.Time{}, time.Time{}, fmt.Errorf("invalid schedule format")
	}

	start, err = time.Parse("15:04", strings.TrimSpace(parts[0]))
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	end, err = time.Parse("15:04", strings.TrimSpace(parts[1]))
	if err != nil {
		return time.Time{}, time.Time{}, err
	}
	return start, end, nil
}

// GenerateSlots генерирует слоты каждые 30 минут
func GenerateSlots(schedule string, occupied []string) ([]map[string]interface{}, error) {
	start, end, err := ParseSchedule(schedule)
	if err != nil {
		return nil, err
	}

	occMap := make(map[string]bool)
	for _, o := range occupied {
		occMap[o] = true
	}

	var slots []map[string]interface{}
	current := start
	for current.Before(end) || current.Equal(end) {
		timeStr := current.Format("15:04")
		slots = append(slots, map[string]interface{}{
			"time":     timeStr,
			"occupied": occMap[timeStr],
		})
		current = current.Add(30 * time.Minute)
	}

	return slots, nil
}

// IsSlotValid проверяет, входит ли время в график
func IsSlotValid(schedule, slot string) bool {
	start, end, err := ParseSchedule(schedule)
	if err != nil {
		return false
	}

	slotTime, err := time.Parse("15:04", slot)
	if err != nil {
		return false
	}

	return (slotTime.Equal(start) || slotTime.After(start)) && slotTime.Before(end)
}
