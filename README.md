# MyFit

Full-stack fitness coaching platform featuring a **Coach/Admin Web Dashboard**, a **dual-view Mobile App (Client View & Admin View)**, and a **Node.js + PostgreSQL (Neon)** REST API with real-time Server-Sent Events sync.

## Features

### Web Coach Dashboard (`/`)
- **Home:** Leads, Plans To Assign, Plans To Update, Completing Soon, Messages, Check-ins, Active Clients donut chart, Sales overview, Upcoming Appointments.
- **Clients:** Leads, Plans To Assign, Active Clients (filter chips, QR Coach App card, profile/plans/check-ins/notes tabs), Inactive Clients, Add New Client & Assign Plans.
- **Messages:** Direct Messages (attachments + live sync), Broadcasts (segmented send/schedule), and Configuration.
- **Check-ins:** Pending/Reviewed queue, progress comparison, feedback replies, and configurable check-in form.
- **Fitness:** Exercises (49 seeded with anatomy illustrations & step guides), Workouts (Gym/Home toggle), Cardio, and multi-week Schedules.
- **Nutrition:** Food Items (32 seeded with live **1-for-1 serving ↔ grams converter**), Recipes, Meal Plans (macro rings), Supplements, Supplement Plans, Meal Schedules, and 1-for-1 conversion settings.
- **Resources & Explore:** Curated PDFs/videos/guides vault with live visibility toggles into the Client App.
- **Appointments:** 7-day Calendar, Group Classes, 1-on-1 Sessions, Locations, and booking Configuration.
- **Smart Flow:** Automated onboarding, lead nurture, and renewal message sequences.
- **Payment Plans:** Subscription & one-time packages, assign-to-client checkout, and sales ledger.
- **Client App Preview, Website Editor & Settings.**

### Mobile App (`/mobile.html`)
Switch seamlessly between **Client View** and **Admin View** in the top switcher bar:
- **Client View:** Onboarding, Home (7-day calendar strip, Day/Week view), Workout Preview (Gym/Home toggle + dark live Workout Flow player + Exercise Detail), Nutrition Diary & Meal Plan (1-for-1 gram logging), Blue Water Tracker & Stats, Direct Messages, Progress/Trends/Workout Stats (bar+line combo chart & streak dots), and Explore/Payment Plans.
- **Admin View:** Mobile KPIs & Active Clients donut, client list, live coach chat replies, check-in approval & feedback, and schedule agenda.

## Tech Stack
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, custom SVG charts
- **Backend:** Node.js 24 (`node:http`), PostgreSQL via `pg` (`node-postgres`), Server-Sent Events
- **Database:** PostgreSQL (configured via `DATABASE_URL` and `DATABASE_URL_UNPOOLED` — Neon ready)

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables:
   ```bash
   cp .env.example .env
   # Set DATABASE_URL (pooled) and DATABASE_URL_UNPOOLED (direct)
   ```
3. Initialize schema & seed sample data:
   ```bash
   npm run seed
   ```
4. Build and run:
   ```bash
   npm run build
   npm start
   ```
   - Coach Web Dashboard: `http://127.0.0.1:4000/`
   - Mobile App (Client & Admin View): `http://127.0.0.1:4000/mobile.html`

   For development with hot reload:
   ```bash
   npm run dev
   ```

## Demo Accounts (`/api/auth/login`)
- **Coach / Admin:** `coach@myfit.app` / `admin123`
- **Client:** `gaurav@myfit.app` / `client123`
