# SettleUp

A real-time B2B invoicing and payment platform that integrates conversation, invoice management, and automated payment settlement.

## Overview

SettleUp resolves the friction of managing business communications, invoice creation, and payment collection across disjointed tools. It enables service providers and clients to communicate in real time, generate invoices directly inside active conversations, and settle balances seamlessly. The application is built for freelancers, consultants, and small B2B service businesses seeking a consolidated billing and messaging workflow.

## Features

- **User Authentication**: Secure phone and password authentication with BCrypt hashing and JWT-based session authorization.
- **1-on-1 Messaging**: Real-time conversation threads powered by Spring WebSocket (STOMP and SockJS).
- **In-Chat Invoicing**: Create and track formal invoices directly within conversation channels.
- **Payment Link Generation**: On-demand Razorpay payment link generation for pending invoices with automated chat dispatch.
- **Automated Webhook Settlement**: Real-time invoice status synchronization and payment receipt confirmation triggered by Razorpay webhooks.
- **Manual Cash Settlements**: Seller-authorized cash payment marking with secondary password verification.
- **Encrypted Banking Details**: Bank account storage secured using AES-GCM authenticated encryption.
- **Marketplace Payouts**: Automated fund routing and commission splitting (95% seller payout / 5% platform fee) via Razorpay Route.

## Tech Stack

- **Java 17** & **Spring Boot 3.2.4**
- **Spring Security** & **JWT** (`io.jsonwebtoken:jjwt`)
- **Spring Data JPA** & **Hibernate**
- **PostgreSQL** (compatible with local PostgreSQL or Supabase)
- **Spring WebSocket** (STOMP broker over SockJS)
- **Razorpay Java SDK**
- **React 19** & **Vite**
- **TailwindCSS**
- **Zustand** (client state management)

## How It Works

The platform follows a layered client-server architecture:

```
Client (React / Vite)
       │
       ▼  HTTP / WebSocket (/ws)
Spring Security Filter (JwtFilter)
       │
       ▼
Controllers (/auth, /chat, /invoices, /payments, /bank-details)
       │
       ▼
Service Layer (Business Logic & External Integrations)
       │
       ├──► Razorpay API (Payment links, account onboarding, route transfers)
       ├──► SimpMessagingTemplate (Real-time WebSocket event broadcasts)
       │
       ▼
Spring Data JPA Repositories
       │
       ▼
PostgreSQL Database
```

- **Authentication Flow**: Users register or log in with their phone number and password. The backend validates credentials against BCrypt hashes and returns a signed JWT token. The client attaches this token as a Bearer token in subsequent requests.
- **Messaging Flow**: Users initiate conversations by recipient ID or phone number. Messages sent to `/chat/message` are stored in PostgreSQL and broadcast to subscribers over `/topic/conversation/{conversationId}`.
- **Payment & Webhook Flow**: When a seller generates a payment link for an invoice, the backend issues an API call to Razorpay and attaches the URL to the chat. Once the buyer completes checkout, Razorpay emits a webhook to `/payments/webhook`. The backend verifies the HMAC-SHA256 signature, updates the invoice status to `PAID`, records a payment entity, broadcasts a confirmation to the chat, and triggers payout routing if the seller is onboarded.

## Project Structure

```text
SettleUp/
├── backend/
│   ├── src/main/java/com/settleup/
│   │   ├── config/          # Security, CORS, WebSocket, and Razorpay configuration
│   │   ├── controller/      # REST endpoints (auth, chat, invoices, payments, bank details)
│   │   ├── dto/             # Request and response data transfer objects
│   │   ├── entity/          # JPA entity definitions and status enums
│   │   ├── repository/      # Spring Data JPA database repositories
│   │   ├── security/        # JWT utilities and authentication filter
│   │   ├── service/         # Business logic (payment gateway, chat, invoices, auth)
│   │   └── util/            # AES-GCM encryption utilities
│   ├── src/main/resources/  # Application configuration (application.properties)
│   └── pom.xml              # Maven dependencies and build definition
└── frontend/
    ├── src/
    │   ├── api/             # Axios client with interceptors
    │   ├── components/      # Shared layout and UI components
    │   ├── pages/           # Application views (Login, Chat, Invoices, Dashboard, Settings)
    │   └── store/           # Zustand authentication state store
    ├── package.json         # Frontend dependencies and npm scripts
    └── vite.config.js       # Vite build configuration
```

## Getting Started

### Prerequisites
- **Java JDK 17+**
- **Apache Maven 3.8+**
- **Node.js 18+** & **npm**
- **PostgreSQL instance** (local or cloud-hosted like Supabase)

### 1. Clone the Repository

```bash
git clone https://github.com/Greekk75/SettleUp.git
cd SettleUp
```

### 2. Configure Environment Variables

#### Backend Configuration
Create a `.env` file in the `backend/` directory by referencing `backend/.env.example`:

```env
# Database Credentials
DB_URL=jdbc:postgresql://<host>:<port>/<database>?tcpKeepAlive=true&preferQueryMode=simple&prepareThreshold=0
DB_USERNAME=<your_db_username>
DB_PASSWORD=<your_db_password>

# JWT Configuration (Must be at least 32 characters)
JWT_SECRET=<your_strong_jwt_secret_at_least_32_characters>
JWT_EXPIRATION=86400000

# Razorpay API Credentials
RAZORPAY_KEY=<your_razorpay_key_id>
RAZORPAY_SECRET=<your_razorpay_secret>

# AES Data Encryption Key
ENCRYPTION_SECRET=<your_encryption_secret_key>
```

> **Security Notice**: Never commit real database passwords, secret keys, or Razorpay credentials to version control. Keep `.env` listed in `.gitignore`.

#### Frontend Configuration
Create a `.env` file in the `frontend/` directory if connecting to a custom backend host (defaults to `http://localhost:8080`):

```env
VITE_API_BASE_URL=http://localhost:8080
```

### 3. Run the Application

#### Start the Backend
Open a terminal in the `backend` folder:

```bash
cd backend
mvn spring-boot:run
```
The backend starts on `http://localhost:8080`.

#### Start the Frontend
Open a separate terminal in the `frontend` folder:

```bash
cd frontend
npm install
npm run dev
```
The frontend starts on `http://localhost:5173`.

> **Note on Webhooks**: To test Razorpay webhook callbacks locally, expose port 8080 using a tunneling tool (such as ngrok) and configure your Razorpay dashboard webhook URL to point to `https://<your-tunnel-domain>/payments/webhook`.

## API Overview

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/auth/register` | Register a new user account | No |
| `POST` | `/auth/login` | Authenticate with phone and password to receive JWT | No |
| `GET` | `/chat/conversations` | Retrieve all conversations for current user | Yes |
| `POST` | `/chat/conversation` | Create or fetch conversation by user ID or phone | Yes |
| `GET` | `/chat/messages/{conversationId}` | Fetch message history for a conversation | Yes |
| `POST` | `/chat/message` | Send a chat message or invoice reference | Yes |
| `GET` | `/invoices` | List invoices where user is seller or buyer | Yes |
| `POST` | `/invoices` | Create a new invoice | Yes |
| `GET` | `/invoices/{id}` | Retrieve specific invoice details | Yes |
| `POST` | `/payments/create-link/{invoiceId}` | Generate a Razorpay payment link for an invoice | Yes |
| `POST` | `/payments/{invoiceId}/manual-pay` | Mark invoice paid with cash (requires seller password) | Yes |
| `GET` | `/payments/invoice/{invoiceId}` | Get payment status and details for an invoice | Yes |
| `POST` | `/payments/webhook` | Process Razorpay payment events and signature validation | No (Signed) |
| `GET` | `/bank-details/me` | Retrieve saved bank details (masked account number) | Yes |
| `POST` | `/bank-details` | Save or update bank account details (AES-GCM encrypted) | Yes |
| `DELETE` | `/bank-details` | Delete saved bank account details | Yes |

## Authentication

Authentication is token-based using JSON Web Tokens (JWT):
- Users log in via `POST /auth/login` with their registered phone number and password.
- Upon successful password validation with `BCryptPasswordEncoder`, the backend signs a JWT using the HMAC-SHA256 algorithm.
- The secret key must be at least 256 bits (32 characters).
- Clients include the token in the `Authorization` header (`Bearer <token>`) on protected requests.
- `JwtFilter` intercepts requests, verifies token validity, extracts the user ID subject, and sets the Spring Security authentication context.

## Database

- **Database Engine**: PostgreSQL, managed with Spring Data JPA and Hibernate (`spring.jpa.hibernate.ddl-auto=update`).
- **Key Entities**:
  - `User`: Stores user profiles, phone numbers, password hashes, and payout identifiers.
  - `Conversation` & `ConversationParticipant`: Models 1-on-1 chat rooms between two registered users.
  - `Message`: Stores conversation messages, message types (`TEXT`, `INVOICE`, `PAYMENT_LINK`, `PAYMENT_CONFIRMATION`), and optional invoice links.
  - `Invoice`: Tracks billed amounts, buyer/seller relationships, descriptions, and invoice states (`PENDING`, `PAID`, `CANCELLED`).
  - `Payment`: Records transaction receipts, payment methods (Razorpay Gateway or Manual Cash), amounts, and timestamps.
  - `BankDetails`: Stores seller bank details with AES-GCM encryption applied to account numbers.

## Testing

- **Backend**:
  Run Maven test lifecycle:
  ```bash
  cd backend
  mvn test
  ```
  *Note: The project includes `spring-boot-starter-test` in `pom.xml`. However, test classes have not yet been added to `src/test/java`, so Maven currently reports zero executed tests.*

- **Frontend**:
  Run ESLint check:
  ```bash
  cd frontend
  npm run lint
  ```
  *Note: A frontend unit testing runner (e.g., Vitest) is not currently configured in `package.json`.*

## Future Improvements

1. **Automated Test Suite**: Implement unit and integration tests using JUnit 5, Mockito, MockMvc, and Vitest/Testing Library.
2. **Database Migration Tooling**: Replace `ddl-auto=update` with Flyway or Liquibase for versioned, reproducible schema migrations.
3. **Token Lifecycle Management**: Add refresh tokens, token revocation, or Redis-backed session invalidation.
4. **Rate Limiting & Security Hardening**: Add request rate limiting (Bucket4j) to public endpoints (`/auth/*`, `/payments/webhook`).
5. **Containerization**: Provide a root `docker-compose.yml` defining PostgreSQL, the Spring Boot backend, and the Vite frontend for one-command startup.

## Author

Anshul Dekate

- GitHub: [https://github.com/Greekk75](https://github.com/Greekk75)
- LinkedIn: [https://www.linkedin.com/in/anshul-dekate](https://www.linkedin.com/in/anshul-dekate)
