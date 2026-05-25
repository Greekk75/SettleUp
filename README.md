# Settle-Up — B2B Messaging & Invoice Payment Platform

A real-time B2B communication and payment platform that combines chat, invoice generation, and automated payment tracking into a single workflow.

---

# 🚀 Project Overview

Settle-Up is a full-stack fintech-inspired platform designed for freelancers, agencies, consultants, and service providers who want to manage client communication and payments seamlessly.

Instead of using separate tools for:
- chatting with clients,
- generating invoices,
- sending payment links,
- and tracking payments,

Settle-Up unifies everything into one platform.

The application allows sellers to:
- chat with buyers in real time,
- generate invoices directly inside conversations,
- create Razorpay payment links,
- receive automated payment confirmations through webhooks,
- and maintain transaction history securely.

---

# ✨ Features

## 🔐 Authentication & Security
- JWT-based authentication
- Spring Security integration
- BCrypt password hashing
- Secure REST APIs
- Role-based request protection

## 💬 Real-Time Messaging
- One-to-one conversations
- Chat history management
- System-generated payment messages

## 💵 Invoice Management
- Create invoices inside chats
- Invoice tracking
- Invoice status updates

## 💳 Payment Integration
- Razorpay payment link generation
- Secure webhook handling
- Automated payment confirmation
- Payment status synchronization

## 🛡 Security Features
- Encrypted sensitive data
- Secure webhook verification
- Environment variable-based configuration
- SQL injection protection via JPA

## 📊 Transaction Management
- Payment history
- Invoice records
- Buyer/seller tracking

---

# 🏗 Architecture

```text
Frontend (React/Vite)
        │
        ▼
Spring Security + JWT Filter
        │
        ▼
REST Controllers
        │
        ▼
Service Layer (Business Logic)
        │
        ▼
Repository Layer (Spring Data JPA)
        │
        ▼
PostgreSQL Database
        │
        ▼
Razorpay Payment Gateway
```

---

# 🛠 Tech Stack

## Backend
- Java 17
- Spring Boot 3.2.4
- Spring Security
- Spring Data JPA
- Hibernate

## Database
- PostgreSQL

## Authentication
- JWT (JSON Web Token)
- BCrypt Password Encoder

## Payment Gateway
- Razorpay API
- Razorpay Webhooks

## Frontend
- React.js / Vite

## Tools & Deployment
- Maven / Gradle
- Git & GitHub
- Docker (Optional)

---

# 📂 Project Structure

```bash
settle-up/
│
├── backend/
│   ├── controller/
│   ├── service/
│   ├── repository/
│   ├── entity/
│   ├── security/
│   ├── config/
│   └── dto/
│
├── frontend/
│   ├── src/
│   ├── components/
│   ├── pages/
│   └── services/
│
├── .env.example
├── README.md
├── pom.xml
└── application.properties
```

---

# 🔑 Authentication Flow

1. User logs in using phone/email and password.
2. Backend verifies credentials using BCrypt.
3. JWT token is generated.
4. Frontend stores JWT token.
5. Token is attached to every protected API request.
6. Spring Security validates the token before granting access.

---

# 💳 Payment Workflow

1. Seller creates invoice.
2. Backend generates Razorpay payment link.
3. Buyer completes payment.
4. Razorpay sends webhook event.
5. Backend verifies webhook signature.
6. Payment status is updated.
7. Chat receives automated payment confirmation message.

---

# ⚙ Installation & Setup

## 1️⃣ Clone Repository

```bash
git clone https://github.com/your-username/settle-up.git
cd settle-up
```

---

## 2️⃣ Configure Environment Variables

Create a `.env` file:

```env
DB_URL=your_database_url
DB_USERNAME=your_db_username
DB_PASSWORD=your_db_password

JWT_SECRET=your_jwt_secret

RAZORPAY_KEY=your_razorpay_key
RAZORPAY_SECRET=your_razorpay_secret
```

---

## 3️⃣ Backend Configuration

Update `application.properties`

```properties
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}

jwt.secret=${JWT_SECRET}

razorpay.key=${RAZORPAY_KEY}
razorpay.secret=${RAZORPAY_SECRET}
```

---

## 4️⃣ Run Backend

```bash
./mvnw spring-boot:run
```

or

```bash
mvn spring-boot:run
```

---

## 5️⃣ Run Frontend

```bash
npm install
npm run dev
```

---

# 📡 API Endpoints

## Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register user |
| POST | `/auth/login` | Login user |

---

## Chat APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/chat` | Get conversations |
| POST | `/chat/message` | Send message |

---

## Invoice APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/invoice/create` | Create invoice |
| GET | `/invoice/history` | Fetch invoice history |

---

## Payment APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/payments/link` | Generate payment link |
| POST | `/payments/webhook` | Razorpay webhook |

---

# 🔒 Security Practices

- BCrypt password hashing
- JWT authentication
- Secure webhook verification
- Environment variable configuration
- SQL injection prevention using JPA
- Layered architecture for maintainability

---

# 📈 Scalability Considerations

- Stateless JWT authentication
- Layered architecture
- Connection pooling with HikariCP
- Optimized database indexing
- Horizontal scalability support

---

# 🚀 Future Improvements

- WebSocket-based real-time chat
- Group payments
- Multi-user conversations
- AI-powered invoice insights
- Email & push notifications
- Cloud deployment pipeline
- Payment analytics dashboard

---

# 📸 Screenshots

Add screenshots here:
- Login Page
- Chat Interface
- Invoice Creation
- Payment Workflow
- Dashboard









