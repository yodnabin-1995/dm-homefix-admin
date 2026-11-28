# DM HomeFix — Admin Portal

The administration portal for the DM HomeFix home-repair marketplace platform.

## Tech Stack
- React 18 + TypeScript
- Vite 5
- Tailwind CSS v4
- React Router v6
- TanStack Query v5
- Zustand (auth state)
- Recharts (charts)
- Lucide React (icons)

## Pages
| Route | Page |
|---|---|
| `/login` | Admin sign-in |
| `/dashboard` | Overview dashboard with stats & charts |
| `/users` | User management (activate / suspend / delete) |
| `/technicians` | Technician management |
| `/bookings` | Booking management |
| `/jobs` | Job tracking |
| `/reviews` | Reviews & complaints moderation |
| `/payments` | Payment records |
| `/verifications` | Technician verification queue |
| `/notifications` | Platform notifications |
| `/reports` | Analytics & reports |
| `/settings` | Admin settings |

## Development

```bash
npm install
npm run dev        # starts on http://localhost:5175
```

## Environment Variables
Copy `.env.example` to `.env` and update API URLs.

## Backend
Requires the `dm-homefix-backend` services running on ports 3001–3009.
