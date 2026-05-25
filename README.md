# Settle-Up Application

## Project Description
Settle-Up is an expense splitting and settlement platform designed to make sharing costs simple, secure, and transparent. Whether you're splitting bills with roommates, managing group trips, or keeping track of shared expenses, Settle-Up helps you manage who owes what and simplifies the settlement process.

## Features
- **Secure Authentication:** JWT-based user login and registration.
- **Expense Tracking:** Create, edit, and track shared expenses.
- **Automated Settlement:** Intelligent algorithms to calculate the simplest way to settle debts.
- **Dashboards:** Visual reports of your expenses and balances.
- **Data Security:** Encrypted sensitive data, robust access control, and environment-based configuration.

## Tech Stack
- **Backend:** Java 17+, Spring Boot
- **Frontend:** React, Vite, Tailwind CSS, Zustand
- **Database:** PostgreSQL (Supabase)
- **Security:** Spring Security, JWT Token-based Auth

## Architecture Overview
The application follows a standard client-server architecture:
- A stateless RESTful API built with Spring Boot powers the backend.
- A modern SPA built with React consumes the API.
- PostgreSQL serves as the relational database, persisting users, expenses, and groups.
- Authentication state is managed via secure HTTP headers and local storage on the frontend.

## Folder Structure
```text
SettleUp/
├── frontend/               # React (Vite) Frontend
│   ├── src/
│   │   ├── api/            # Axios API client setup
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Application views
│   │   └── store/          # Zustand state management
│   └── .env.example        # Frontend environment template
├── src/                    # Spring Boot Backend
│   ├── main/java/com/settleup/
│   │   ├── config/         # App configs (Security, CORS)
│   │   ├── controller/     # REST Endpoints
│   │   ├── model/          # JPA Entities
│   │   ├── repository/     # Data Access Layer
│   │   ├── security/       # JWT and Auth Logic
│   │   └── service/        # Business Logic
│   └── main/resources/     # Backend configs (application.properties)
├── .env.example            # Backend environment template
└── .gitignore              # Secure VCS exclusion list
```

## Installation Steps

### 1. Clone the repository
```bash
git clone <repository_url>
cd SettleUp
```

### 2. Environment Variable Setup
For security, this project uses environment variables instead of hardcoded credentials.

**Backend Configuration:**
1. Copy the backend template:
   ```bash
   cp .env.example .env
   ```
2. Open `.env` and fill in your secure credentials (DB password, JWT secret, etc.).

**Frontend Configuration:**
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   cp .env.example .env
   ```
2. Adjust `VITE_API_BASE_URL` if your backend is running on a different port.

### 3. Database Setup
- Ensure you have PostgreSQL installed and running, or use a cloud provider like Supabase.
- The application uses Spring Data JPA with `ddl-auto=update`, so tables will be generated automatically upon the first successful run.

### 4. Running the Backend
Ensure you have Maven/Java installed.
```bash
# Load variables and start the server (Linux/macOS)
export $(grep -v '^#' .env | xargs) && ./mvnw spring-boot:run

# Or run it directly from your IDE by configuring the 'EnvFile' plugin or Run Configurations.
```

### 5. Running the Frontend
```bash
cd frontend
npm install
npm run dev
```

## API Overview
- `POST /api/auth/register` - Create a new user
- `POST /api/auth/login` - Authenticate and receive JWT
- `GET /api/users/me` - Get current user profile
- `POST /api/expenses` - Create an expense record

## Authentication Flow
1. User submits credentials to `/api/auth/login`.
2. Backend verifies and returns a JWT.
3. Frontend stores the JWT and attaches it as a `Bearer` token in the `Authorization` header for subsequent requests using Axios interceptors.

## Screenshots Section Placeholder
*(Add screenshots of the Dashboard, Expense Form, and Login Screen here once deployed)*

## Future Improvements
- [ ] Push notifications for new expenses
- [ ] Direct integration with payment gateways for one-click settlements
- [ ] Export reports to PDF/CSV

## Security Notes
- **No Credentials in Code:** All database URIs, API keys, and JWT secrets are managed via `.env`.
- **Ignore Rules:** Secure `.gitignore` is in place to prevent `.env`, `.local`, or `/target/` files from being committed.
- **Vulnerability Checks:** We recommend using `npm audit` and Dependabot for continuous monitoring.

## Deployment Instructions
- **Backend:** Can be Dockerized and deployed to platforms like Render, AWS ECS, or Heroku. Ensure you inject the production environment variables during deployment.
- **Frontend:** Build for production using `npm run build` and deploy the `/dist` folder to Vercel, Netlify, or AWS S3.

## Contributors
- [Your Name] - Lead Developer

## License
This project is licensed under the MIT License.
