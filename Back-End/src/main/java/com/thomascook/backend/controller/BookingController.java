package com.thomascook.backend.controller;

import com.thomascook.backend.dto.BookingRequest;
import com.thomascook.backend.entity.Booking;
import com.thomascook.backend.entity.Hotel;
import com.thomascook.backend.entity.RoomType;
import com.thomascook.backend.entity.User;
import com.thomascook.backend.repository.BookingRepository;
import com.thomascook.backend.repository.RoomTypeRepository;
import com.thomascook.backend.repository.UserRepository;

import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final RoomTypeRepository roomTypeRepository;
    private final EntityManager entityManager;

    public BookingController(
            BookingRepository bookingRepository,
            UserRepository userRepository,
            RoomTypeRepository roomTypeRepository,
            EntityManager entityManager) {

        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.roomTypeRepository = roomTypeRepository;
        this.entityManager = entityManager;
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> createBooking(
            @RequestBody BookingRequest request,
            Authentication authentication) {

        if (request == null
                || request.getHotelId() == null
                || request.getRoomTypeId() == null
                || request.getCheckIn() == null
                || request.getCheckOut() == null
                || request.getGuests() == null) {

            return ResponseEntity.badRequest().body(Map.of(
                    "message",
                    "Please provide the hotel, room type, dates, and guest count."
            ));
        }

        if (authentication == null || authentication.getName() == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Please sign in to create a booking."
            ));
        }

        User user = userRepository.findByEmailIgnoreCase(authentication.getName())
                .orElse(null);

        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of(
                    "message", "Please sign in to create a booking."
            ));
        }

        LocalDate checkIn = request.getCheckIn();
        LocalDate checkOut = request.getCheckOut();

        if (checkIn.isBefore(LocalDate.now())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Check-in cannot be in the past."
            ));
        }

        if (!checkOut.isAfter(checkIn)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Check-out must be after check-in."
            ));
        }

        if (request.getGuests() < 1 || request.getGuests() > 10) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Guests must be between 1 and 10."
            ));
        }

        Hotel hotel = entityManager.find(Hotel.class, request.getHotelId());

        if (hotel == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message", "Hotel not found."
            ));
        }

        RoomType roomType = roomTypeRepository.findById(request.getRoomTypeId())
                .orElse(null);

        if (roomType == null || roomType.getHotel() == null
                || !roomType.getHotel().getId().equals(hotel.getId())) {

            return ResponseEntity.badRequest().body(Map.of(
                    "message", "The selected room type does not belong to this hotel."
            ));
        }

        if (roomType.getMaxGuests() == null
                || request.getGuests() > roomType.getMaxGuests()) {

            return ResponseEntity.badRequest().body(Map.of(
                    "message",
                    "The selected room can accommodate up to "
                            + (roomType.getMaxGuests() == null
                            ? "an unspecified number of"
                            : roomType.getMaxGuests())
                            + " guests."
            ));
        }

        if (roomType.getTotalRooms() == null || roomType.getTotalRooms() <= 0) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "Room availability is not configured for this room type."
            ));
        }

        Long overlappingBookings = entityManager.createQuery(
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

        if (overlappingBookings >= roomType.getTotalRooms()) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "No rooms of this type are available for the selected dates."
            ));
        }

        long nights = ChronoUnit.DAYS.between(checkIn, checkOut);
        BigDecimal pricePerNight = roomType.getPricePerNight();

        if (pricePerNight == null || pricePerNight.signum() < 0) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                    "message", "Room pricing is not configured correctly."
            ));
        }

        BigDecimal totalPrice = pricePerNight.multiply(BigDecimal.valueOf(nights));

        String bookingReference = "TC-" +
                UUID.randomUUID()
                        .toString()
                        .substring(0, 8)
                        .toUpperCase();

        Booking booking = new Booking(
                hotel,
                checkIn,
                checkOut,
                request.getGuests()
        );

        booking.setRoomType(roomType);

        // Use the authenticated account's details, not frontend-supplied details.
        booking.setGuestName(user.getFullName());
        booking.setGuestEmail(user.getEmail());
        booking.setBookingReference(bookingReference);
        booking.setTotalPrice(totalPrice);
        booking.setStatus("CONFIRMED");

        Booking savedBooking = bookingRepository.save(booking);

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Booking created successfully.");
        response.put("bookingId", savedBooking.getId());
        response.put("bookingReference", savedBooking.getBookingReference());
        response.put("hotelName", hotel.getName());
        response.put("roomTypeId", roomType.getId());
        response.put("roomTypeName", roomType.getName());
        response.put("checkIn", savedBooking.getCheckIn().toString());
        response.put("checkOut", savedBooking.getCheckOut().toString());
        response.put("guests", savedBooking.getGuests());
        response.put("nights", nights);
        response.put("pricePerNight", pricePerNight);
        response.put("totalPrice", savedBooking.getTotalPrice());
        response.put("status", savedBooking.getStatus());

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<?> getBookings(Authentication authentication) {

        List<Booking> bookings = entityManager.createQuery(
                        "SELECT b FROM Booking b " +
                                "JOIN FETCH b.hotel " +
                                "LEFT JOIN FETCH b.roomType " +
                                "WHERE LOWER(b.guestEmail) = LOWER(:email) " +
                                "ORDER BY b.id DESC",
                        Booking.class
                )
                .setParameter("email", authentication.getName())
                .getResultList();

        return ResponseEntity.ok(
                bookings.stream()
                        .map(this::toBookingResponse)
                        .toList()
        );
    }

    @GetMapping("/lookup")
    public ResponseEntity<?> lookupBooking(
            @RequestParam String reference,
            @RequestParam(required = false) String email,
            Authentication authentication) {

        if (reference == null || reference.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Booking reference is required."
            ));
        }

        return bookingRepository
                .findByBookingReferenceIgnoreCaseAndGuestEmailIgnoreCase(
                        reference.trim(),
                        authentication.getName()
                )
                .<ResponseEntity<?>>map(booking ->
                        ResponseEntity.ok(toBookingResponse(booking)))
                .orElseGet(() ->
                        ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                                "message",
                                "No booking found for your account with that reference."
                        )));
    }

    @DeleteMapping("/cancel")
    @Transactional
    public ResponseEntity<?> cancelBooking(
            @RequestParam String reference,
            @RequestParam(required = false) String email,
            Authentication authentication) {

        if (reference == null || reference.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "Booking reference is required."
            ));
        }

        var bookingOptional =
                bookingRepository.findByBookingReferenceIgnoreCaseAndGuestEmailIgnoreCase(
                        reference.trim(),
                        authentication.getName()
                );

        if (bookingOptional.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message",
                    "No booking found for your account with that reference."
            ));
        }

        Booking booking = bookingOptional.get();

        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "This booking has already been cancelled."
            ));
        }

        booking.setStatus("CANCELLED");
        bookingRepository.save(booking);

        return ResponseEntity.ok(Map.of(
                "message", "Booking cancelled successfully.",
                "bookingReference", booking.getBookingReference(),
                "status", booking.getStatus()
        ));
    }

    private Map<String, Object> toBookingResponse(Booking booking) {
        Map<String, Object> response = new HashMap<>();

        response.put("id", booking.getId());
        response.put("bookingReference", booking.getBookingReference());
        response.put("hotelName", booking.getHotel().getName());
        response.put("location", booking.getHotel().getLocation());
        response.put("guestName", booking.getGuestName());
        response.put("guestEmail", booking.getGuestEmail());
        response.put("checkIn", booking.getCheckIn().toString());
        response.put("checkOut", booking.getCheckOut().toString());
        response.put("guests", booking.getGuests());
        response.put("totalPrice", booking.getTotalPrice());
        response.put(
                "status",
                booking.getStatus() == null ? "CONFIRMED" : booking.getStatus()
        );

        if (booking.getRoomType() != null) {
            response.put("roomTypeId", booking.getRoomType().getId());
            response.put("roomTypeName", booking.getRoomType().getName());
        }

        return response;
    }
}