# Index0 Technologies API (Phase 3)

## Setup

1. Create a virtual environment and install dependencies:

```bash
python -m venv .venv
. .venv/Scripts/activate
pip install -r requirements.txt
```

2. Copy the example env file:

```bash
copy .env.example .env
```

3. Fill in:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_JWT_SECRET`

## Run

```bash
uvicorn app.main:app --reload --port 8000
```

## Docker

From `backend/`:

```bash
docker compose up --build
```

The API will be available at `http://127.0.0.1:8080`.

## Endpoints

- `GET /health` public health check
- `GET /me` requires Supabase access token (Bearer)
- `GET /admin/health` requires admin user (checked against `public.admin_users`)
- `GET /programs?type=course|internship|project` public catalog
- `POST /enrollments` create enrollment (authenticated)
- `GET /enrollments` list enrollments for student (authenticated)
- `GET /admin/programs` admin list programs
- `POST /admin/programs` admin create program
- `PUT /admin/programs/{program_id}` admin update program
- `DELETE /admin/programs/{program_id}` admin delete program
- `GET /certificates` list student certificates (authenticated)
- `GET /certificates/verify?certificate_id=...` public verification
- `POST /admin/certificates` admin issue certificate
- `PATCH /admin/certificates/{certificate_id}/revoke` admin revoke certificate
- `GET /admin/certificates` admin list certificates
- `GET /admin/students` admin list students
- `GET /admin/enrollments` admin list enrollments
- `POST /payments/orders` create Razorpay order (authenticated)
- `POST /payments/verify` verify Razorpay payment (authenticated)

## Auth

Send the Supabase access token from the frontend:

```
Authorization: Bearer <access_token>
```

Tokens are validated server-side via Supabase JWKS. `SUPABASE_JWT_SECRET` is only needed for legacy HS256 tokens.

## Payments (Razorpay)

Set these environment variables in `backend/.env`:

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`

## Production Notes

- Set `APP_ENV=production` to disable docs and dev CORS defaults.
- Restrict `ALLOWED_ORIGINS` to your real frontend domains.
- Ensure `SUPABASE_URL` matches the Supabase project used by the frontend.
