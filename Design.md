# Design Document

## Thomas Cook Hotel Booking Application

## 1. Architecture

The Thomas Cook Hotel Booking Application follows a frontend-backend-database architecture. The frontend provides the user interface, the backend handles application logic and API requests, and MySQL stores the application data.

### Frontend

The frontend is developed using Angular and TypeScript. It provides the interface for browsing hotels, viewing hotel details and room types, selecting check-in and check-out dates, checking room availability, and making bookings.

The frontend also displays room availability counts and booking confirmation information. After a booking is confirmed, the frontend refreshes the availability information so the updated room count can be displayed on the home screen.

### Backend

The backend is developed using Java and Spring Boot. It exposes REST API endpoints used by the Angular frontend.

The backend retrieves hotel and room information, calculates room availability for selected dates, validates booking requests, creates bookings, and handles cancellation. It communicates with MySQL to retrieve and update persistent application data.

### Database

MySQL is used to store hotel information, room types, and booking records. The database maintains the relationships between hotels, room types, and bookings.

### Request Flow

1. The user performs an action in the Angular frontend.
2. Angular sends an HTTP request to the Spring Boot backend.
3. The backend processes the request and accesses MySQL when required.
4. The backend returns a response to the frontend.
5. Angular updates the displayed information based on the response.

```text
User
  |
  v
Angular Frontend
  |
  | HTTP / REST API
  v
Spring Boot Backend
  |
  | Database queries
  v
MySQL Database
```

The frontend and backend can run separately during development. The frontend can be hosted as a static website, while the complete booking flow can be demonstrated with the backend and MySQL running locally.

## 2. Database Design

The application uses MySQL for persistent data storage.

### Main Entities

**Hotel**

The Hotel entity stores information about each hotel, including its identifying information and hotel details displayed in the application.

**Room Type**

The Room Type entity represents a category of rooms offered by a hotel. It stores room-type information and room inventory used by the availability calculation.

**Booking**

The Booking entity stores a user's booking information, including the selected room type, booking dates, and booking status. The booking status is used to determine whether a booking should affect room availability.

### Relationships

A hotel can have multiple room types.

A booking is associated with a room type and a booking date range. The selected room type determines which hotel's room inventory is used when calculating availability.

The relationships between these entities are represented through the backend entity mappings and database structure.

### Important Constraints and Availability Rules

- Each hotel and room type is identified by its database identifier.
- A room type belongs to a hotel.
- A booking refers to the room type being booked.
- Booking dates and booking status are used when determining room availability.
- Cancelled bookings are excluded from availability calculations.
- Room availability is calculated separately for the selected date range.
- A booking request is checked against the available inventory before it is saved.

The application calculates availability using the room type's total inventory and the number of bookings that overlap the requested dates. The application does not use the hotel's general room-count field as a substitute for room-type inventory when calculating date-based availability.

## 3. API Design

The Angular frontend communicates with the Spring Boot backend through REST APIs. The backend processes requests and returns data or booking results to the frontend.

### Main API Operations

| HTTP Method | Endpoint or operation | Purpose |
|---|---|---|
| GET | `/api/hotels` | Retrieves hotel information for the home screen. |
| GET | `/api/hotels/{hotelId}/rooms` | Retrieves room types for a hotel and supports availability information for the requested dates. |
| POST | Booking creation endpoint | Submits a booking request for validation and storage. |
| Booking cancellation operation | Booking cancellation endpoint | Changes a booking to cancelled status so it no longer affects availability. |

The hotel and room availability routes are part of the application's API. Booking creation and cancellation are handled by the booking controller.

The frontend uses the returned hotel and room information to display availability and uses the booking response to display confirmation information. The exact HTTP route and method for each booking operation are defined by the backend controller.

## 4. Booking Logic

### Date Validation

The application uses check-in and check-out dates to determine the requested booking period.

The selected dates are sent to the backend when checking room availability. The backend uses the date range to identify bookings that overlap the requested period.

A valid booking period must represent a meaningful stay. The application should reject a request where the check-out date is not after the check-in date. Date validation should be enforced by the backend so that invalid requests cannot be accepted by bypassing the frontend.

### Room Availability

Room availability is calculated using the selected room type and booking dates.

The backend identifies bookings that overlap the requested date range. Cancelled bookings are excluded from the calculation because they should not reserve room inventory.

The available room count is calculated by subtracting the number of overlapping active bookings from the total inventory for the selected room type.

The frontend uses this information to display available room counts and filter room options based on availability and guest capacity.

### Booking Confirmation

When a user submits a booking, the backend checks the booking request and room availability before saving the booking.

A successful booking is stored with its selected room type, booking dates, and booking status. The frontend displays the booking confirmation after the backend successfully creates the booking.

After confirmation, the frontend refreshes room availability. This allows the home screen to display the updated room count rather than continuing to show the count from before the booking.

### Pricing

Room pricing is presented as part of the room information used by the booking flow. The application should use the price associated with the selected room type when displaying the booking cost.

The booking cost must be based on the pricing information and calculation implemented in the application. This document does not assume an additional tax, fee, discount, or payment calculation that is not part of the implemented booking flow.

### Cancellation

When a booking is cancelled, its status is changed to `CANCELLED`.

Cancelled bookings are excluded from room availability calculations. As a result, a cancelled booking no longer reduces the available inventory for overlapping dates.

The frontend can refresh availability after cancellation so the updated room count is displayed.

## 5. Design Decisions

### Angular and TypeScript

Angular was selected for the frontend because it supports a component-based application structure and TypeScript. This helps organize the hotel listing, hotel details, room availability, and booking interface into maintainable parts.

### Spring Boot and Java

Spring Boot was selected for the backend because it supports Java-based REST API development and integration with database access. It provides a structured way to implement the application's hotel, availability, and booking operations.

### MySQL

MySQL was selected because the application stores related data such as hotels, room types, and bookings. A relational database is suitable for representing these relationships and storing booking records persistently.

### REST API Communication

The frontend and backend communicate through REST APIs. This keeps the user interface separate from the business logic and database operations.

The frontend can be hosted independently, while the backend can be run locally or deployed separately. This separation makes development and testing easier, although it requires the frontend to be configured with the correct backend API address.

### Alternatives and Trade-offs

Other frontend frameworks, backend frameworks, and databases could also be used to build a hotel booking application. Angular, Spring Boot, and MySQL were selected because they provide a structured approach to frontend development, backend API implementation, and relational data storage.

The main trade-off is that the application requires separate setup and configuration for the frontend, backend, and database. This is more involved than a single application, but it keeps the user interface, application logic, and data storage separate.

## 6. Simultaneous Bookings

The application checks room availability before creating a booking.

However, checking availability and saving a booking are separate operations. If two users attempt to book the last available room at nearly the same time, both requests may observe the same available count before either booking is saved.

This creates a possible race condition. An availability check alone does not guarantee that simultaneous requests cannot overbook the inventory.

A production-ready implementation should protect the availability check and reservation operation with an appropriate database transaction and concurrency-control strategy. For example, the backend could use database locking or another database-enforced reservation mechanism to ensure that only one request can reserve the final available room.

The current application should therefore be treated as a demonstration booking system unless its booking operation has been verified to prevent simultaneous overbooking.

## 7. Surprise Feature

### Date-Based Availability with Automatic Room Count Refresh

The application includes date-based room availability and automatic room count refresh after a booking is confirmed.

The purpose of this feature is to show users how many rooms are available for their selected dates and to keep the displayed count consistent with the latest booking activity.

Users select check-in and check-out dates. The frontend sends the selected dates to the backend, which calculates room availability using the room type's inventory and overlapping bookings.

After a booking is confirmed, the frontend refreshes availability and displays the updated room count on the home screen.

This feature connects the booking workflow with the availability display and helps prevent users from relying on an outdated count after completing a booking.

The feature is implemented through Angular frontend components, Spring Boot availability and booking logic, and MySQL booking records.

## 8. Limitations and Improvements

### Current Limitations

- The complete booking flow depends on the Spring Boot backend and MySQL database being available. Hosting only the frontend does not provide a fully hosted booking service.
- The frontend and backend require API configuration to communicate correctly when they run in separate environments.
- The application uses hotel, room-type, and booking data prepared for demonstration purposes rather than a live hotel inventory system.
- An availability check followed by a booking save can have a race condition if simultaneous requests attempt to reserve the last available room. The application requires verified concurrency protection before being used for production bookings.
- The application does not provide a complete production payment-processing flow.
- Email or SMS booking notifications are not part of the demonstrated booking flow.
- The application has not been established as a production system with load testing, monitoring, and operational support.

### Future Improvements

- Deploy the Spring Boot backend and MySQL database to a reliable hosting environment.
- Add and verify database transactions and concurrency control to prevent overbooking.
- Integrate a secure payment gateway for online payments.
- Add email or SMS notifications for booking confirmation and cancellation.
- Improve authentication and authorization for user accounts and booking operations.
- Add more hotel search, filtering, and sorting options.
- Add automated unit, integration, and end-to-end tests for booking and cancellation scenarios.
- Improve error handling, logging, and monitoring.
- Add production deployment configuration, database backups, and security hardening.
- Conduct load and concurrency testing before using the application in a production environment.

## Conclusion

The Thomas Cook Hotel Booking Application demonstrates a web-based hotel booking workflow using Angular, Spring Boot, and MySQL. It supports hotel browsing, date-based room availability, booking creation, confirmation, and cancellation-related availability updates.

The design separates the frontend, backend, and database to make the application easier to develop and maintain. Further work on deployment, concurrency protection, automated testing, and production security would be required before using the application as a live booking service.
