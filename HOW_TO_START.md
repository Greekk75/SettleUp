# 🚀 SettleUp — How to Start the Project

A complete step-by-step guide to run SettleUp locally from scratch.

---

## 📋 Prerequisites

Make sure the following are installed before you begin:

| Tool | Version | Download |
|------|---------|----------|
| Java JDK | 17+ | https://adoptium.net |
| Maven | 3.8+ | https://maven.apache.org |
| Node.js | 18+ | https://nodejs.org |
| ngrok | Latest | https://ngrok.com/download |

---

## 1. 🗄️ Environment Variables (Backend)

Copy `.env.example` to `.env` in the `d:\SettleUp\backend\` directory and fill in your credentials:

```env
# Database (Supabase PostgreSQL)
DB_URL=jdbc:postgresql://aws-1-ap-south-1.pooler.supabase.com:5432/postgres?tcpKeepAlive=true&preferQueryMode=simple&prepareThreshold=0
DB_USERNAME=postgres.<your-supabase-project-ref>
DB_PASSWORD=<your-supabase-password>

# JWT Settings
JWT_SECRET=<at-least-32-character-secret-key>
JWT_EXPIRATION=86400000

# Razorpay
RAZORPAY_KEY=<your-razorpay-key-id>
RAZORPAY_SECRET=<your-razorpay-secret>

# Data Encryption
ENCRYPTION_SECRET=<your-encryption-key>
```

> ⚠️ Never commit the `.env` file — it is already listed in `.gitignore`.

---

## 2. 🔧 Start the Backend (Spring Boot)

Open a terminal in the backend directory `d:\SettleUp\backend\`:

```bash
# Navigate to backend directory
cd backend

# Run the Spring Boot server
mvn spring-boot:run
```

- Backend starts on **http://localhost:8080**
- WebSocket endpoint available at **ws://localhost:8080/ws**
- Wait for the log line: `Started SettleUpApplication in X.XXX seconds`

### Troubleshooting Backend
- **Port already in use?** Kill the process on port 8080:
  ```powershell
  netstat -ano | findstr :8080
  taskkill /PID <PID> /F
  ```
- **DB connection failed?** Double-check your `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` in `.env`.
- **Maven not found?** Ensure Maven is added to your system `PATH`.

---

## 3. 🌐 Start the Frontend (React + Vite)

Open a **new terminal** in the `d:\SettleUp\frontend\` directory:

```bash
# Install dependencies (only needed first time)
npm install

# Start the development server
npm run dev
```

- Frontend starts on **http://localhost:5173**
- Hot-reload is enabled — changes reflect instantly in the browser.

### Frontend Environment Variables
If the frontend has its own `.env`, check `d:\SettleUp\frontend\.env.example` and create `d:\SettleUp\frontend\.env`:

```env
VITE_API_BASE_URL=http://localhost:8080
```

> Update this URL to your ngrok URL when testing Razorpay webhooks (see Step 4).

---

## 4. 🔒 Start ngrok (For Razorpay Webhooks)

ngrok exposes your local backend to the internet so Razorpay can send payment webhook callbacks.

### Step 1 — Authenticate ngrok (first time only)
```bash
ngrok config add-authtoken <your-ngrok-auth-token>
```
Get your auth token from: https://dashboard.ngrok.com/get-started/your-authtoken

### Step 2 — Start ngrok tunnel
Open a **new terminal** and run:
```bash
ngrok http 8080
```

- ngrok will display a public URL like: `https://abc123.ngrok-free.app`
- Copy this URL — you need it for Razorpay.

### Step 3 — Update Razorpay Webhook URL
1. Go to https://dashboard.razorpay.com → **Settings → Webhooks**
2. Set the webhook URL to:
   ```
   https://abc123.ngrok-free.app/api/payments/webhook
   ```
3. Select the events: `payment.captured`, `payment.failed`
4. Save the webhook.

> ⚠️ ngrok URL changes every time you restart it. Update Razorpay webhook URL accordingly.

---

## 5. 💳 Razorpay Setup

### Test Mode Keys
- Use `rzp_test_*` keys for development (no real money involved).
- Get your test keys from: https://dashboard.razorpay.com/app/keys

### Backend `.env` Razorpay config:
```env
RAZORPAY_KEY=rzp_test_xxxxxxxxxxxx
RAZORPAY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
```

### Frontend Razorpay Key:
If the frontend uses Razorpay Checkout JS, ensure it's also set (check `frontend/.env`):
```env
VITE_RAZORPAY_KEY=rzp_test_xxxxxxxxxxxx
```

### Test Card Details (Test Mode)
| Field | Value |
|-------|-------|
| Card Number | 4111 1111 1111 1111 |
| Expiry | Any future date |
| CVV | Any 3 digits |
| OTP | 1234 |

---

## 6. 🗃️ Database (Supabase)

- Dashboard: https://supabase.com/dashboard
- Tables are auto-created by Spring Boot JPA (`spring.jpa.hibernate.ddl-auto` setting).
- To inspect data: Go to **Supabase Dashboard → Table Editor**

---

## 7. ✅ Startup Checklist

Run through this checklist every time you start the project:

- [ ] `.env` file exists in `d:\SettleUp\backend\` with all values filled
- [ ] Backend running on `http://localhost:8080`
- [ ] Frontend running on `http://localhost:5173`
- [ ] ngrok running and tunnel URL is active (if testing payments)
- [ ] Razorpay webhook URL updated with latest ngrok URL
- [ ] Supabase database is reachable

---

## 8. 🛑 Stopping the Project

| Service | How to Stop |
|---------|-------------|
| Backend | `Ctrl + C` in the Maven terminal |
| Frontend | `Ctrl + C` in the Vite terminal |
| ngrok | `Ctrl + C` in the ngrok terminal |

---

## 9. 🧱 Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Backend | Spring Boot 3.2, Java 17 |
| Frontend | React 19, Vite, TailwindCSS |
| Database | PostgreSQL (hosted on Supabase) |
| Auth | JWT (Spring Security) |
| Payments | Razorpay |
| Real-time | WebSockets (STOMP + SockJS) |
| Tunneling | ngrok |

---

## 10. 📁 Project Structure

```
SettleUp/
├── backend/                # Spring Boot backend
│   ├── src/
│   │   └── main/java/com/settleup/
│   │       ├── controller/ # REST API controllers
│   │       ├── service/    # Business logic
│   │       ├── entity/     # JPA database entities
│   │       ├── repository/ # Spring Data repositories
│   │       ├── dto/        # Request/Response DTOs
│   │       └── config/     # Security, WebSocket config
│   ├── .env                # 🔒 Backend secrets (gitignored)
│   ├── .env.example        # Template for env variables
│   └── pom.xml             # Maven dependencies
├── frontend/               # React + Vite frontend
│   └── src/
│       ├── components/     # Reusable UI components
│       ├── pages/          # Page-level components
│       └── store/          # Zustand state management
├── README.md               # Overview documentation
└── HOW_TO_START.md         # ← You are here
```
