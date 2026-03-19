# Room Rental Management System

Khmer name: `ប្រព័ន្ធគ្រប់គ្រងបន្ទប់ផ្ទះជួល`

Production-style rental room admin system for Cambodia with:

- React + Vite + Tailwind frontend
- Express + PostgreSQL backend
- JWT authentication and role-based access
- Rooms, tenants, contracts, utilities, invoices, payments, settings, and reports

## Project Structure

```text
backend/
  sql/
    schema.sql
    seed.sql
  src/
    config/
    db/
    middleware/
    modules/
    utils/
    app.js
    server.js
  tests/
frontend/
  src/
    api/
    components/
    context/
    pages/
    routes/
    services/
    utils/
```

## Demo Login

- `admin / 123456`
- `staff / 123456`

## Backend Setup

1. Create a PostgreSQL database:

```sql
CREATE DATABASE room_rental_management;
```

2. Copy env file:

```bash
cd backend
copy .env.example .env
```

3. Update `DATABASE_URL` and `JWT_SECRET` in `backend/.env`.
   Optional for the AI analyst workspace:
   add `AI_ANALYST_PROVIDER`, then configure either `GROQ_API_KEY` or `OPENAI_API_KEY`.
   Groq is the default recommended provider in `.env.example`.

4. Run schema and seed:

```bash
psql -U postgres -d room_rental_management -f sql/schema.sql
psql -U postgres -d room_rental_management -f sql/seed.sql
```

5. Start backend:

```bash
npm install
npm run dev
```

Backend default URL: `http://localhost:4000`

## Frontend Setup

1. Copy env file:

```bash
cd frontend
copy .env.example .env
```

2. Start frontend:

```bash
npm install
npm run dev
```

Frontend default URL: `http://localhost:5173`

## Useful Commands

Backend test:

```bash
cd backend
npm test
```

Frontend production build:

```bash
cd frontend
npm run build
```

## Notes

- `billing_month` is stored as a PostgreSQL `DATE` using the first day of the month.
- Utility totals, invoice subtotal, total, and balance are enforced by the database.
- Monthly invoice generation is based on active contracts.
- Staff can manage tenants, utilities, invoices, payments, and reports, but not users or settings.
- Reports now include an AI expert system summary plus an AI Analyst Workspace.
- The AI workspace supports `auto`, `groq`, and `openai` providers.
- The analyst can answer from the current report snapshot, diagnose likely workflow issues, and explain how to use the main system modules.

## AI Analyst Setup

Add one of these configurations to `backend/.env`:

```bash
AI_ANALYST_PROVIDER=groq
GROQ_API_KEY=your-groq-key
GROQ_MODEL=openai/gpt-oss-20b
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_REASONING_EFFORT=low
```

```bash
AI_ANALYST_PROVIDER=openai
OPENAI_API_KEY=your-openai-key
OPENAI_MODEL=gpt-5-mini
OPENAI_REASONING_EFFORT=low
```

Inside the Reports page, the AI Analyst Workspace now has its own form where staff can:

- choose the AI provider
- choose the analysis mode
- choose the system area or module
- describe the issue or situation
- ask for analysis, troubleshooting, or workflow guidance

## Future Improvements

- Add pagination and table exports
- Add stronger audit reporting and filters
- Add automated migrations with a migration tool
- Add more backend integration tests with a seeded test database
- Add print branding assets and optional Khmer PDF templates
