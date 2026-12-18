# SaveFood — Food Waste Reduction Platform

A semester project demonstrating HTML, CSS, vanilla JavaScript, React, Node.js/Express, PostgreSQL, JWT authentication, an external public API, and an AI-assisted recipe feature.

## Features
- Pantry CRUD: create, read, update, delete products with quantity, category and expiry date.
- Expiry tracking: Fresh / Expiring Soon / Expired status and filters.
- AI recipe suggestions based on pantry ingredients and expiry dates.
- Open Food Facts product lookup (backend proxy).
- Registration/login with bcrypt password hashing and JWT.
- PostgreSQL persistence, protected routes, `user` and `admin` roles.
- Statistics, food-saving tips, contact form.
- Responsive layout and accessible form labels.

## Requirements
- Node.js 20+ and npm
- PostgreSQL 14+ (or a compatible hosted PostgreSQL database)

## Run locally
1. Create a PostgreSQL database named `savefood`.
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL` and `JWT_SECRET`.
3. Install and run the backend:
   ```bash
   cd server
   npm install
   npm run dev
   ```
4. In another terminal install and run the frontend:
   ```bash
   cd client
   npm install
   npm run dev
   ```
5. Open the Vite URL shown in the terminal (normally http://localhost:5173).

The backend initializes the required tables automatically when it starts.

## Environment variables (`server/.env`)
- `PORT` — backend port (default 3000)
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — long random secret; never commit it
- `FRONTEND_URL` — frontend origin (default http://localhost:5173)
- `HF_TOKEN` — optional Hugging Face token for hosted Qwen recipe generation; without it, a local ingredient-based recipe fallback keeps the feature available

## Main API routes
| Method | Route | Auth | Purpose |
|---|---|---|---|
| GET | `/api/status` | No | API status |
| POST | `/api/auth/register` | No | Register |
| POST | `/api/auth/login` | No | Login and issue JWT |
| GET | `/api/products` | Yes | List current user's pantry |
| POST | `/api/products` | Yes | Add product |
| PUT | `/api/products/:id` | Yes | Update product |
| DELETE | `/api/products/:id` | Yes | Delete product |
| GET | `/api/stats` | Yes | User statistics |
| GET | `/api/external/food/:name` | Yes | Open Food Facts lookup |
| POST | `/api/ai/recipes` | Yes | Ingredient/expiry-based recipe suggestions |
| POST | `/api/contact` | No | Submit feedback |

## Demo account
Register a new account using the registration page. The first registered account is assigned the `admin` role; later accounts are `user`. Do not use real passwords in coursework demos.

## Testing checklist
- Register a new user; try duplicate email.
- Login with correct and incorrect passwords.
- Call `/api/products` without a token and with an invalid token (401).
- Add, edit, search/filter and delete a pantry item.
- Try missing product name and invalid expiry date (400).
- Try a food lookup for a common product and an unknown product.
- Generate AI recipe suggestions with an empty pantry and with ingredients.
- Verify data remains after refresh.

## Project structure
- `client/` — React + Vite application (Lab 4 onward)
- `server/` — Express API, PostgreSQL, JWT and integrations (Lab 5, 6, Endterm)
- `lab1-3/` — standalone HTML/CSS/vanilla-JS learning version covering the earlier lab requirements
