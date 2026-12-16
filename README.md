# Sweety – Blood Glucose Tracker

A full-stack blood glucose tracking application built with React, Node.js, Express and PostgreSQL. Sweety helps users record, manage and monitor their daily glucose readings through dashboards, reports and trend visualizations.

## Live Application

- **Frontend:** https://sweety-glucose-tracker-kappa.vercel.app
- **Backend API:** https://sweety-glucose-tracker-byn9.onrender.com
- **GitHub Repository:** https://github.com/umaGannamani/sweety-glucose-tracker

## Demo Account

- **Email:** demo@sweety.com
- **Password:** Demo@12345

Use the demo account to explore the application.

## Features

### Authentication and Security
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected application routes.
- User-specific reading access and data isolation.

### Glucose Reading Management
- Create, view, update and delete glucose readings.
- Four daily reading slots:
  - Morning (fasting)
  - After breakfast
  - After lunch
  - After dinner
- Glucose value validation: integer between 40 and 600 mg/dL.
- Maximum four readings per user per day.
- One reading per time slot per day.
- Future-date validation.
- Server-side pagination.
- Filter readings by date range and time slot.

### Dashboard
- Highest glucose reading.
- Lowest glucose reading.
- Daily average.
- Total daily readings.
- Daily glucose visualization.
- Weekly, monthly and custom glucose trend charts.

### Reports
- Daily glucose report.
- Month-to-date report.
- Previous full-month report.
- High, low, average and total reading statistics.
- Daily reading details.
- PDF report export.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, React Router |
| Styling | CSS |
| Charts | Recharts |
| Backend | Node.js, Express.js |
| Database | PostgreSQL (Neon) |
| Authentication | JWT, bcrypt |
| API Integration | Axios |
| API Testing | Postman |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

## Project Structure

```text
sweety-glucose-tracker/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── styles/
│   ├── .env.example
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── seed.js
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

## Local Installation and Setup

### Prerequisites

- Node.js and npm
- PostgreSQL database
- Git

### 1. Clone the repository

```bash
git clone https://github.com/umaGannamani/sweety-glucose-tracker.git
cd sweety-glucose-tracker
```

### 2. Configure the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:

```env
PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_jwt_secret
NODE_ENV=development
```

Configure your PostgreSQL database and execute the SQL schema to create the required tables and constraints.

### 3. Seed demo data

```bash
npm run seed
```

This creates a demo user and sample glucose readings.

### 4. Start the backend

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 5. Configure the frontend

Open another terminal:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` folder:

```env
VITE_API_URL=http://localhost:5000/api
```

### 6. Start the frontend

```bash
npm run dev
```

Open the local URL displayed by Vite, usually:

`http://localhost:5173`

## Environment Variables

### Backend

| Variable | Description |
|---|---|
| PORT | Backend server port |
| DATABASE_URL | PostgreSQL connection string |
| JWT_SECRET | Secret used to sign JWT tokens |
| NODE_ENV | Application environment |

### Frontend

| Variable | Description |
|---|---|
| VITE_API_URL | Backend API base URL |

Never commit `.env` files or expose database credentials and JWT secrets.

## API Endpoints

All reading and report endpoints require a valid JWT token in the Authorization header.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Login a user |

### Glucose Readings

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/readings` | Get readings |
| POST | `/api/readings` | Create a reading |
| PUT | `/api/readings/:id` | Update a reading |
| DELETE | `/api/readings/:id` | Delete a reading |

### Reports and Trends

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Daily report |
| GET | `/api/reports/month-to-date` | Month-to-date report |
| GET | `/api/reports/previous-month` | Previous month report |
| GET | `/api/reports/trends?type=weekly` | Weekly trends |
| GET | `/api/reports/trends?type=monthly&month=YYYY-MM` | Monthly trends |
| GET | `/api/reports/trends?type=custom&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` | Custom date trends |

### Reading Filters and Pagination

The readings endpoint supports query parameters:

- `page` – Page number
- `limit` – Records per page
- `startDate` – Filter start date
- `endDate` – Filter end date
- `time_slot` – Filter by reading slot

Example:

```text
GET /api/readings?page=1&limit=10
```

## Validation and Security

- Passwords are hashed using bcrypt.
- JWT middleware protects private endpoints.
- Database queries use parameterized SQL.
- Reading records are scoped to the authenticated user.
- Duplicate daily time slots are prevented.
- Daily reading limits are enforced.
- Invalid glucose values and future dates are rejected.
- PostgreSQL constraints provide additional data integrity.

## Testing

API functionality and validation were manually tested using Postman, including:

- Registration and login.
- Reading CRUD operations.
- Duplicate slot and daily limit validation.
- Invalid glucose values and future-date validation.
- Pagination and filters.
- Daily, monthly and custom trend reports.
- Unauthorized access rejection.
- User-specific data access protection.

## Deployment

| Component | Platform |
|---|---|
| React frontend | Vercel |
| Node.js API | Render |
| PostgreSQL database | Neon |

The deployed frontend communicates with the Render API using the `VITE_API_URL` environment variable.

## Assumptions and Future Improvements

- Each user manages their own glucose records.
- Each user can record up to four readings per day, one per defined time slot.
- Glucose readings are stored in mg/dL.
- Reports calculate statistics from the readings available in the selected period.
- Future enhancements could include doctor access, reminders, notifications and additional health insights.

---

**Developed as a full-stack developer hiring assignment.**