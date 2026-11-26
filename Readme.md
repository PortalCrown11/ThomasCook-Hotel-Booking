# Thomas Cook Hotel Booking Application

## Project Overview

The Thomas Cook Hotel Booking Application is a web-based hotel booking system developed using Angular, Spring Boot, and MySQL.

The application allows users to browse hotels, view room types, check room availability for selected dates, make bookings, and view booking confirmations.

## Technologies Used

- Frontend: Angular and TypeScript
- Backend: Java and Spring Boot
- Database: MySQL
- API: REST API
- Build tool: Maven

## Main Features

- Display available hotels
- View hotel details and room types
- Search for room availability using check-in and check-out dates
- Display available room counts
- Create hotel bookings
- Display booking confirmation
- Update room availability after a booking

## Five Additional Features

1. **Date-Based Room Availability**  
   Users can search for rooms using check-in and check-out dates. The application checks bookings that overlap the selected date range to determine room availability.

2. **Guest Capacity Filtering**  
   The application checks whether a room type can accommodate the requested number of guests and filters out unsuitable room options.

3. **Hotel Comparison**  
   Users can compare hotel information through the comparison section on the home screen, helping them evaluate available options.

4. **Automatic Room Count Update After Booking**  
   After a booking is confirmed, the application refreshes room availability so the updated count is displayed on the home screen.

5. **Availability Update After Cancellation**  
   Cancelled bookings are excluded from availability calculations, allowing the affected rooms to become available for other bookings.

## Project Structure

ThomasCook Assignment Submission/
├── Front-End/
├── Back-End/
├── Database/
│   ├── schema.sql
│   └── sample-data.sql
├── Screenshots/
├── Demo Video/
│   └── demo-recording.mp4
├── README.md
├── DESIGN.md
├── AI-ASSISTANCE.md
└── .gitignore

## Prerequisites

Install the following software:

- Node.js and npm
- Angular CLI, if required by the project
- Java JDK [enter the version used by the backend]
- MySQL [enter the version used]
- Maven, if not using the Maven wrapper
- Git

## Database Setup

1. Start MySQL.
2. Create a database for the application.
3. Run `Database/schema.sql`.
4. Run `Database/sample-data.sql`.
5. Configure the backend database connection using your local MySQL credentials.

Do not use production credentials in the submitted source code.

## Running the Backend

1. Open a terminal in the `Back-End` folder.
2. Configure the MySQL connection in the backend configuration.
3. Start the Spring Boot application.

Using Maven:

```bash
mvn spring-boot:run
```

If the project includes the Maven wrapper, use the appropriate wrapper command instead.

The backend usually runs on port 8080 unless configured otherwise.

## Running the Frontend

1. Open a terminal in the `Front-End` folder.
2. Install the dependencies:

```bash
npm install
```

3. Start Angular:

```bash
ng serve
```

4. Open the local URL displayed in the terminal, usually `http://localhost:4200`.

Ensure the frontend API configuration points to the running Spring Boot backend.

## Database Scripts

- `Database/schema.sql` contains the database structure.
- `Database/sample-data.sql` contains sample records used to demonstrate the application.

## Screenshots and Demo

Application screenshots are available in the `Screenshots` folder.

The full application demonstration is available in `Demo Video/demo-recording.mp4`.

The recording demonstrates the application running with the locally hosted backend and MySQL database.

## Live Frontend

The frontend is hosted as a static website. The complete booking flow is demonstrated in the included recording.

## Design Document

Refer to [DESIGN.md] for the architecture, database design, API design, booking logic, design decisions, concurrency considerations, surprise feature, and limitations.

## AI Assistance

Refer to [AI-ASSISTANCE.md] for details about AI tools used during development and documentation.

## Author

- Name: Prince Pal
- Course/Class: MCA
- College: Thakur Institute of Management Studies Career Development and Research
- Email: princevpal11@gmail.com

- ## Demo Video

https://drive.google.com/file/d/1N91o-AyAYZiu74QbQjA3PaSoiRbmlUaI/view?usp=sharing
