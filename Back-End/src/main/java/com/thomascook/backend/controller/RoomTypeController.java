package com.thomascook.backend.controller;

import com.thomascook.backend.entity.Hotel;
import com.thomascook.backend.entity.RoomType;
import com.thomascook.backend.repository.HotelRepository;
import com.thomascook.backend.repository.RoomTypeRepository;

import jakarta.persistence.EntityManager;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/hotels/{hotelId}/rooms")
public class RoomTypeController {

    private final RoomTypeRepository roomTypeRepository;
    private final HotelRepository hotelRepository;
    private final EntityManager entityManager;

    public RoomTypeController(
            RoomTypeRepository roomTypeRepository,
            HotelRepository hotelRepository,
            EntityManager entityManager) {

        this.roomTypeRepository = roomTypeRepository;
        this.hotelRepository = hotelRepository;
        this.entityManager = entityManager;
    }

    /**
     * Returns room types for a hotel.
     * If dates are provided, calculates availability for those dates.
     */
    @GetMapping
    public ResponseEntity<?> getRoomTypes(
            @PathVariable Long hotelId,
            @RequestParam(required = false) LocalDate checkIn,
            @RequestParam(required = false) LocalDate checkOut,
            @RequestParam(required = false) Integer guests) {

        if (hotelId == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Hotel ID is required."
            ));
        }

        if ((checkIn == null) != (checkOut == null)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Provide both check-in and check-out dates."
            ));
        }

        if (checkIn != null && !checkOut.isAfter(checkIn)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Check-out must be after check-in."
            ));
        }

        if (guests != null && guests < 1) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Guest count must be at least 1."
            ));
        }

        if (!hotelRepository.existsById(hotelId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message", "Hotel not found."
            ));
        }

        List<RoomType> roomTypes = roomTypeRepository.findByHotelId(hotelId);

        List<Map<String, Object>> response = roomTypes.stream()
                .map(roomType -> {
                    Map<String, Object> room = new HashMap<>();

                    room.put("id", roomType.getId());
                    room.put("hotelId", hotelId);
                    room.put("name", roomType.getName());
                    room.put("description", roomType.getDescription());
                    room.put("bedType", roomType.getBedType());
                    room.put("roomSizeSqm", roomType.getRoomSizeSqm());
                    room.put("maxGuests", roomType.getMaxGuests());
                    room.put("pricePerNight", roomType.getPricePerNight());
                    room.put("totalRooms", roomType.getTotalRooms());
                    room.put("imageUrl", roomType.getImageUrl());
                    room.put("amenities", roomType.getAmenities());

                    int availableRooms = roomType.getTotalRooms() == null
                            ? 0
                            : roomType.getTotalRooms();

                    if (checkIn != null && checkOut != null) {
                        Long bookedRooms = entityManager.createQuery(
                                        "SELECT COUNT(b) FROM Booking b " +
                                                "WHERE b.roomType.id = :roomTypeId " +
                                                "AND (b.status IS NULL OR b.status <> 'CANCELLED') " +
                                                "AND b.checkIn < :checkOut " +
                                                "AND b.checkOut > :checkIn",
                                        Long.class
                                )
                                .setParameter("roomTypeId", roomType.getId())
                                .setParameter("checkIn", checkIn)
                                .setParameter("checkOut", checkOut)
                                .getSingleResult();

                        availableRooms = Math.max(
                                0,
                                availableRooms - bookedRooms.intValue()
                        );
                    }

                    boolean canAccommodateGuests =
                            guests == null
                                    || (roomType.getMaxGuests() != null
                                    && guests <= roomType.getMaxGuests());

                    room.put("availableRooms", availableRooms);
                    room.put(
                            "available",
                            availableRooms > 0 && canAccommodateGuests
                    );
                    room.put("canAccommodateGuests", canAccommodateGuests);

                    return room;
                })
                .toList();

        return ResponseEntity.ok(response);
    }

    /**
     * Suggests up to three alternative date ranges for a room type.
     *
     * Keeps the original stay length and checks the next 14 possible
     * check-in dates using the same overlap rule as getRoomTypes().
     */
    @GetMapping("/{roomTypeId}/date-suggestions")
    public ResponseEntity<?> getDateSuggestions(
            @PathVariable Long hotelId,
            @PathVariable Long roomTypeId,
            @RequestParam LocalDate checkIn,
            @RequestParam LocalDate checkOut,
            @RequestParam(required = false, defaultValue = "1") Integer guests) {

        if (checkIn == null || checkOut == null) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Provide both check-in and check-out dates."
            ));
        }

        if (!checkOut.isAfter(checkIn)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Check-out must be after check-in."
            ));
        }

        if (guests == null || guests < 1 || guests > 10) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Guests must be between 1 and 10."
            ));
        }

        if (!hotelRepository.existsById(hotelId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message", "Hotel not found."
            ));
        }

        RoomType roomType = roomTypeRepository.findById(roomTypeId)
                .orElse(null);

        if (roomType == null
                || roomType.getHotel() == null
                || !roomType.getHotel().getId().equals(hotelId)) {

            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message", "Room type not found for this hotel."
            ));
        }

        if (roomType.getMaxGuests() == null
                || guests > roomType.getMaxGuests()) {
            return ResponseEntity.ok(List.of());
        }

        int totalRooms = roomType.getTotalRooms() == null
                ? 0
                : roomType.getTotalRooms();

        if (totalRooms <= 0) {
            return ResponseEntity.ok(List.of());
        }

        long nights = ChronoUnit.DAYS.between(checkIn, checkOut);
        LocalDate today = LocalDate.now();

        List<Map<String, Object>> suggestions = new ArrayList<>();

        // Check the next 14 possible check-in dates.
        // Keep the original number of nights for each suggestion.
        for (int offset = 1; offset <= 14; offset++) {
            LocalDate suggestedCheckIn = checkIn.plusDays(offset);
            LocalDate suggestedCheckOut = suggestedCheckIn.plusDays(nights);

            // Do not suggest a check-in date in the past.
            if (suggestedCheckIn.isBefore(today)) {
                continue;
            }

            Long bookedRooms = entityManager.createQuery(
                            "SELECT COUNT(b) FROM Booking b " +
                                    "WHERE b.roomType.id = :roomTypeId " +
                                    "AND (b.status IS NULL OR b.status <> 'CANCELLED') " +
                                    "AND b.checkIn < :checkOut " +
                                    "AND b.checkOut > :checkIn",
                            Long.class
                    )
                    .setParameter("roomTypeId", roomTypeId)
                    .setParameter("checkIn", suggestedCheckIn)
                    .setParameter("checkOut", suggestedCheckOut)
                    .getSingleResult();

            int availableRooms = Math.max(
                    0,
                    totalRooms - bookedRooms.intValue()
            );

            if (availableRooms > 0) {
                Map<String, Object> suggestion = new HashMap<>();

                suggestion.put("checkIn", suggestedCheckIn.toString());
                suggestion.put("checkOut", suggestedCheckOut.toString());
                suggestion.put("availableRooms", availableRooms);

                suggestions.add(suggestion);

                // Return at most three suggestions.
                if (suggestions.size() == 3) {
                    break;
                }
            }
        }

        return ResponseEntity.ok(suggestions);
    }
}