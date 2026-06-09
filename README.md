# Pawn Shop Management System

A web-based system to manage a small/medium pawn shop: customers, pawned
items, loan contracts, interest payments, overdue alerts, and forfeiture.

- **Frontend:** React + Vite + Tailwind CSS
- **Backend:** Node.js + Express + Sequelize ORM
- **Database:** SQLite now (zero-install) → switch to MySQL later (one line)
- **Currency:** USD

---

## How to run (development)

Open **two terminals**.

### 1) Backend (port 5000)

```powershell
cd "c:\Web-Based System\backend"
npm install          # first time only
npm run db:sync      # create tables (first time only)
npm run db:seed      # create default admin (first time only)
npm run dev          # start API at http://localhost:5000
```

### 2) Frontend (port 5173)

```powershell
cd "c:\Web-Based System\frontend"
npm install          # first time only
npm run dev          # start UI at http://localhost:5173
```

Then open **http://localhost:5173** and log in:

```
Username: admin
Password: admin123
```

---

## Project structure

```
Web-Based System/
├── backend/
│   ├── src/
│   │   ├── config/database.js     # SQLite/MySQL connection (1-line switch)
│   │   ├── models/                # users, customers, pawn_items,
│   │   │                          #   pawn_contracts, payments + relations
│   │   ├── controllers/           # auth, contract, payment, customer, upload
│   │   ├── middleware/auth.js     # JWT verify + role-based access
│   │   ├── routes/index.js        # all /api endpoints
│   │   ├── utils/finance.js       # interest & 30-day cycle math
│   │   ├── scripts/               # db:sync, db:seed
│   │   └── server.js
│   ├── data/pawnshop.sqlite       # the database file (auto-created)
│   └── uploads/                   # uploaded item/customer images
└── frontend/
    └── src/
        ├── api/client.js          # axios + auto JWT
        ├── context/AuthContext.jsx
        ├── components/Layout.jsx
        └── pages/                 # Login, Dashboard, NewLoan
```

---

## Core API endpoints

| Method | Endpoint                      | Purpose                                   |
|--------|-------------------------------|-------------------------------------------|
| POST   | `/api/auth/login`             | Log in, returns JWT                       |
| POST   | `/api/contracts`              | Create a pawn loan (customer+item+terms)  |
| GET    | `/api/contracts`              | List all contracts                        |
| GET    | `/api/contracts/overdue`      | Flag + list overdue contracts             |
| POST   | `/api/payments`               | Record interest / redemption payment      |
| POST   | `/api/contracts/:id/forfeit`  | Move item to sales inventory (admin only) |
| POST   | `/api/uploads`                | Upload an item image                      |

---

## Business rules implemented

- **Auto interest:** `monthly_interest = principal × (rate% / 100)`.
- **30-day cycle:** paying interest pushes the due date forward 30 days.
- **Overdue:** contracts past their due date are flagged automatically.
- **Forfeit grace period:** an item can only be forfeited after **15 days**
  past due (configurable in `contractController.js`).
- **Redemption:** full payoff closes the contract and returns the item.

---

## Switching to MySQL later

1. In `backend/.env` set `DB_DIALECT=mysql` and fill the `MYSQL_*` values.
2. `cd backend && npm install mysql2`
3. `npm run db:sync` to create the tables in MySQL.

No application code changes are required (thanks to Sequelize).
