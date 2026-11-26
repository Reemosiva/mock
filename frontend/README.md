# Mock frontend

React + Tailwind UI for the existing Mock API (`/api/v1`).

## Run

From `frontend/`:

```
npm install
npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:3000`. Start the backend on port 3000 first.

## Routes

- `/login` — `POST /api/v1/signin`
- `/register` — `POST /api/v1/signup`
- `/forgot-password` — forgot → OTP → reset (`/forgot-password`, `/verify-otp`, `PUT /reset-password`)
- `/setup` — name, DOB, course, resume (`POST /upload-resume`)
- `/dashboard` — ATS (`POST /resume-evaluation`) and LiveKit interview (`POST /chat-session`)
- `/profile` — view / edit saved details

Name, date of birth, and course are stored in the browser (the user API has no profile fields). Resume text is stored on the backend.
