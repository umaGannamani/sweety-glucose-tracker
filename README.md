# Sweety – Blood Glucose Tracker

A full-stack blood glucose tracking application built with React, Node.js, Express, and PostgreSQL. Sweety allows users to securely record daily glucose readings, manage measurement history, and view reports to understand their glucose trends.

## Features

### Authentication
- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Protected routes and user-specific data access.

### Glucose Reading Management
- Add, view, edit, and delete glucose readings.
- Four daily measurement slots:
  - Morning (fasting)
  - After breakfast
  - After lunch
  - After dinner
- Glucose value validation: integer between 40 and 600 mg/dL.
- Maximum of four readings per day.
- One reading per time slot per day.
- Future dates are not allowed.

### Dashboard
- Highest glucose reading.
- Lowest glucose reading.
- Daily average.
- Total readings recorded.
- Glucose trend chart.
- Today's reading summary.

### Reports
- Daily report with selectable date.
- Month-to-date report.
- Previous full-month report.
- Highest, lowest, average, and total reading statistics.
- Daily reading details.

### Profile
- View registered user's name.
- View email address.
- Display account information.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React, Vite |
| Routing | React Router |
| API Integration | Axios |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Node.js, Express |
| Database | PostgreSQL |
| Database Hosting | Neon |
| Authentication | JWT |
| Password Security | bcrypt |
| API Testing | Postman |
| Version Control | Git and GitHub |

## Project Structure

```text
sweety/
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       └── styles/
│
├── server/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── models/
│       ├── seed.js
│       └── server.js
│
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the project:

- Node.js (v18 or later recommended)
- npm
- PostgreSQL database (local PostgreSQL or Neon)
- Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/umaGannamani/sweety-glucose-tracker.git

cd sweety-glucose-tracker
```

### 2. Backend Setup

```bash
cd server

npm install
```

Create a `.env` file inside the `server` directory using `server/.env.example` as a reference.

Configure the following environment variables:

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_jwt_secret
NODE_ENV=development
```

Replace the database URL and JWT secret with your own values.

The PostgreSQL database must contain the required `users` and `readings` tables with their constraints.

### 3. Seed Demo Data

From the `server` directory, run:

```bash
npm run seed
```

The seed script creates or updates a demo account and inserts sample glucose readings for the current database date.

Demo credentials:

| Field | Value |
|---|---|
| Email | demo@sweety.com |
| Password | Demo@12345 |

**Note:** Run the seed script only against a database where you intend to create the demo account and sample readings.

### 4. Start the Backend

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

### 5. Frontend Setup

Open another terminal:

```bash
cd client

npm install
```

Create a `.env` file inside `client` if required by your frontend API configuration.

For the local backend, configure:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## API Endpoints

All protected endpoints require a JWT bearer token in the Authorization header.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login user |

### Glucose Readings

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/readings` | Get logged-in user's readings |
| POST | `/api/readings` | Create a glucose reading |
| PUT | `/api/readings/:id` | Update a reading |
| DELETE | `/api/readings/:id` | Delete a reading |

### Reports

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Get daily report |
| GET | `/api/reports/month-to-date` | Get current month report |
| GET | `/api/reports/previous-month` | Get previous full-month report |

### Example Authorization Header

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

## Validation and Security

- Passwords are hashed using bcrypt before storage.
- JWT middleware protects private API endpoints.
- Reading queries are restricted to the authenticated user's ID.
- Database constraints prevent duplicate readings for the same user, date, and time slot.
- Glucose values are restricted to integers between 40 and 600.
- Future reading dates are rejected.
- Transactions and database locking are used to protect daily reading limits during concurrent requests.

## Testing

### Backend API Testing

Use Postman to test:

- User registration and login.
- Authentication and unauthorized requests.
- Reading creation, retrieval, updating, and deletion.
- Invalid glucose values and time slots.
- Duplicate time slots.
- Maximum four readings per day.
- Future date validation.
- User-specific reading access.
- Daily, month-to-date, and previous-month reports.

### Frontend Code Quality

From the `client` directory:

```bash
npm run lint
```

## Assumptions and Future Improvements

### Assumptions
- Glucose readings are stored in mg/dL.
- Each user can record a maximum of four readings per day.
- Each of the four defined time slots can have only one reading per user per day.
- Month-to-date reports cover the first day of the current calendar month through the current database date.
- Previous-month reports cover the complete previous calendar month.

### Future Improvements
- Pagination and filtering for reading history.
- Enhanced glucose trend visualizations.
- Export reports as PDF.
- Automated frontend and backend tests.
- Docker-based deployment.
- Additional healthcare professional features.

## Author

**Uma Gannamani**

GitHub: https://github.com/umaGannamani

## Disclaimer

Sweety is a glucose tracking application developed for the hiring assignment. It is intended for recording and viewing glucose measurements and is not a substitute for professional medical advice, diagnosis, or treatment.