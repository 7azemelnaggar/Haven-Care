# Haven Care

A hospital appointment booking website for Haven Care's three Brooklyn clinics. Patients can browse doctors, read profiles and request appointments. Admins manage the doctor list, which is stored in MongoDB, through a REST API.

Web Programming course project, Third Level.

## Team

| Name | Student ID |
| --- | --- |
| Hazem ElNaggar | 2406245601 |
| Jana ElDesouky | 2406243302 |
| Baraa Ashraf | 2406248237 |
| Aly Salem | 2406241881 |
| Farah Hossam | 2406247218 |
| Galal Mohamed | 2406241793 |
| Ahmed Ibrahim | 2406242981 |

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, vanilla JavaScript (no framework), bundled web fonts |
| Backend | Node.js 20+, Express 5 |
| Database | MongoDB with Mongoose 9 |
| Other | `dotenv` (config), `cors`, `fetch` API (`frontend/api.js`) |

Doctors are stored in MongoDB. The landing page's department cards, the doctors list, the profile page and the appointment form's doctor list all load them from the API, and show a loading state while they wait and a message if the request fails. The landing page's testimonials come from a `reviews` collection. Appointment requests are stored in MongoDB too: the booking form sends them to the API and My Appointments loads and cancels them through it. Patient accounts are still stored in the browser (`localStorage` / `sessionStorage`), as in Phase 1.

## Project structure

```
haven-care-phase1/
├── backend/
│   ├── models/            Mongoose schemas: Doctor.js, Appointment.js, Review.js
│   ├── utils/rules.js     Booking rules (name, email, phone, date, time)
│   ├── test/              Unit tests for the booking rules (npm test)
│   ├── data.js            12 starter doctors and 5 patient reviews
│   ├── seed.js            Loads data.js into MongoDB
│   ├── server.js          Express app: every API route + serves the frontend
│   └── .env.example       Template for backend/.env
├── frontend/              HTML pages, CSS, JS and fonts
└── docs/screenshots/      Images used in this README
```

## How to run

**Requirements:** [Node.js](https://nodejs.org/) 20 or newer, plus a MongoDB server: a local install, Docker, or a free MongoDB Atlas cluster.

1. **Start MongoDB.** If it isn't already running as a service, you can start it with Docker:

   ```powershell
   docker run -d --name haven-mongo -p 27017:27017 mongo:7
   ```

2. **Install the backend dependencies:**

   ```powershell
   cd backend
   npm install
   ```

3. **Create your `.env` file** from the template. Change `MONGODB_URI` if you use Atlas or a different port:

   ```powershell
   Copy-Item .env.example .env
   ```

4. **Seed the database** with the 12 starter doctors and 5 patient reviews. This deletes any doctors and reviews already in the database first (appointments are kept):

   ```powershell
   npm run seed
   ```

5. **Start the server:**

   ```powershell
   npm start
   ```

   Use `npm run dev` instead to restart automatically when files change.

6. Open **http://localhost:3000**. Express serves the frontend, so every page and the API share one origin.

### Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/haven-care` | MongoDB connection string |
| `PORT` | `3000` | Port the server listens on (`frontend/api.js` expects 3000) |

## Routes

### Pages

Express serves these from `frontend/`.

| Path | Page |
| --- | --- |
| `/` or `/index.html` | Landing page (light and dark themes). The department cards are built from `GET /api/doctors`: one card per specialty, plus an "Our team" card. The testimonials slider loads `GET /api/reviews` |
| `/doctors.html` | Doctor list from the API, with search and specialty filter (e.g. `?specialty=Cardiology&q=tan`) |
| `/doctor.html?id=<_id>` | A doctor's profile, loaded by MongoDB `_id` |
| `/appointment.html` | Appointment request form with validation; sends the request to the API |
| `/my-appointments.html` | The signed-in patient's requests, loaded from the API (can be cancelled) |
| `/manage.html` | Admin page: add, edit and delete doctors in the database |
| `/login.html`, `/register.html`, `/forgot-password.html` | Patient account pages |
| `/about.html` | About, locations, FAQ and contact |
| `/legal.html` | Privacy, terms and accessibility |

### REST API

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Description | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/doctors` | List all doctors, sorted by name | 200 | 400 |
| GET | `/doctors/:id` | Get one doctor by MongoDB `_id` | 200 | 400 (bad id), 404 |
| POST | `/doctors` | Create a doctor (JSON body) | 201 | 400 (validation) |
| PUT | `/doctors/:id` | Update some or all fields of a doctor | 200 | 400, 404 |
| DELETE | `/doctors/:id` | Delete a doctor | 200 | 400, 404 |

**Query filters** for `GET /doctors`, which can be combined:

| Parameter | Example | Matches |
| --- | --- | --- |
| `specialty` | `?specialty=Cardiology` | Exact specialty (case-insensitive) |
| `clinic` | `?clinic=Park Slope` | Exact clinic (case-insensitive) |
| `q` | `?q=maya` | Part of a doctor's name or specialty |
| `minRating` | `?minRating=4.8` | Rating greater than or equal to the value |

**Doctor fields:** `name`*, `specialty`*, `title`, `years`* (≥ 0), `rating` (0–5), `reviews` (≥ 0), `clinic`*, `days`, `languages`, `photo` (URL), `bio`, `focus` (array of strings), `education`. Fields marked * are required. `_id`, `createdAt` and `updatedAt` are set by the server.

Example:

```powershell
curl.exe -X POST http://localhost:3000/api/doctors -H "Content-Type: application/json" -d '{\"name\":\"Dr. Test\",\"specialty\":\"Cardiology\",\"years\":3,\"clinic\":\"Park Slope\"}'
```

Errors are returned as JSON, for example `{ "error": "Invalid data", "details": ["Clinic is required"] }`.

#### Appointments

| Method | Endpoint | Description | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/appointments` | List appointments, newest date first, with the doctor's name, specialty, photo and clinic. `?email=` returns only that patient's bookings | 200 | 400 (bad email) |
| POST | `/appointments` | Request an appointment (JSON body) | 201 | 400 (validation, wrong day, wrong specialty), 404 (doctor), 409 (slot taken) |
| PATCH | `/appointments/:id/cancel` | Cancel a booking. Body: `{ "email": "..." }`, the email it was booked under | 200 | 400 (bad id, already cancelled, past date), 404 |

**Appointment fields:** `doctorId`* (or `doctorName`), `date`* (`YYYY-MM-DD`, today up to one year ahead), `time`* (`Morning (8am–12pm)`, `Afternoon (12pm–4pm)` or `Evening (4pm–7pm)`), `name`* (first and last name), `phone`* (Egyptian mobile), `email`*, `specialty`, `note` (up to 300 characters), `userEmail` (the signed-in account; defaults to `email`). The server sets `status` (`Pending` or `Cancelled`), `cancelledAt` and the timestamps.

Booking rules: the doctor must exist, work in the chosen specialty and work on that weekday (a doctor with no `days` accepts any day). Each doctor, date and time can hold only one Pending booking; a unique index in MongoDB enforces this even when two requests arrive at once. Cancelled bookings free the slot. A booking whose date has passed shows as Completed on My Appointments.

Appointment responses use the shape `{ "success": true, "data": ... }`, or `{ "success": false, "message": "..." }` on error.

#### Reviews

| Method | Endpoint | Description | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/reviews` | List the patient reviews shown in the landing page's testimonials slider, in slider order | 200 | — |

**Review fields:** `name`*, `role` (default `Patient`), `visits`* (≥ 1), `rating`* (1–5), `text`* (up to 200 characters), `avatar` (photo URL; empty shows the first letter of the name), `date`* (when it was written; the page shows it as "6 months ago"), `order` (position in the slider).

## Seed data

`backend/data.js` contains 12 doctors and 5 patient reviews. The doctors are 4 each in Primary care, Cardiology and Family medicine, spread across the Brooklyn Heights, Park Slope and Fort Greene clinics. The first six are the doctors from the Phase 1 site. The reviews use `monthsAgo` instead of a fixed date, so seed.js stores a date that many months before the day you seed. `npm run seed` replaces everything in the `doctors` and `reviews` collections with these lists. It runs the schema validators, so invalid data stops the seed with an error.

## Screenshots

Each page in the light and dark theme (1280 × 860).

**Landing page**

| Light | Dark |
| --- | --- |
| ![Landing page, light](docs/screenshots/index.png) | ![Landing page, dark](docs/screenshots/index-dark.png) |

**Landing page: department cards loaded from the API**

| Light | Dark |
| --- | --- |
| ![Department cards, light](docs/screenshots/index-cards.png) | ![Department cards, dark](docs/screenshots/index-cards-dark.png) |

**Doctors list**

| Light | Dark |
| --- | --- |
| ![Doctors list, light](docs/screenshots/doctors.png) | ![Doctors list, dark](docs/screenshots/doctors-dark.png) |

**Doctor profile**

| Light | Dark |
| --- | --- |
| ![Doctor profile, light](docs/screenshots/doctor.png) | ![Doctor profile, dark](docs/screenshots/doctor-dark.png) |

**Appointment form**

| Light | Dark |
| --- | --- |
| ![Appointment form, light](docs/screenshots/appointment.png) | ![Appointment form, dark](docs/screenshots/appointment-dark.png) |

**Manage doctors (admin, connected to MongoDB)**

| Light | Dark |
| --- | --- |
| ![Manage doctors, light](docs/screenshots/manage.png) | ![Manage doctors, dark](docs/screenshots/manage-dark.png) |

## Notes

- This is a demo. Don't enter real patient information. Passwords are hashed with SHA-256 in the browser, which is not production security.
- `manage.html` has no login yet, so anyone who can open the site can edit doctors.
