# ResQ AI – Disaster Response & Resource Optimization System

Cloud-Based AI-Driven Disaster Response, Real-Time Resource Coordination & Route Optimization Platform.

---

## 🚀 Teammate Quickstart

### 1. Clone the Repository (Branch: `rohi`)
```bash
git clone <YOUR_PRIVATE_GITHUB_REPO_URL> -b rohi
cd "updated project"
```

### 2. Configure Environment Variables
Copy `.env.example` to create your local `.env` file:
```bash
# In the project root (or inside backend/)
copy .env.example .env     # Windows PowerShell / CMD
# or: cp .env.example .env # Linux / macOS
```
> **Security Note:** Never commit `.env` to Git. It is automatically ignored by `.gitignore`. Ask your team lead for the shared credentials (Neon Database, Gemini API key, OpenWeather API key, OpenRouteService API key).

---

## 🛠 Running the Application

### Option A: With Cloud Database (PostgreSQL / Neon)
Ensure your `.env` contains the valid `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, and `JWT_SECRET`.

1. **Start Backend (Port 8081):**
   ```powershell
   cd backend
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=postgres
   ```
2. **Start Frontend (Port 5173):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

### Option B: Zero-Config Local Mode (H2 In-Memory)
You can test the entire app locally without any external database or API keys! In this mode, H2 in-memory DB and realistic mock services (weather, routing, notifications) run automatically.

1. **Start Backend:**
   ```powershell
   cd backend
   ./mvnw spring-boot:run
   ```
2. **Start Frontend:**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

---

## 🌐 URLs & API Access

| Service | URL | Notes |
| :--- | :--- | :--- |
| **Frontend Web App** | `http://localhost:5173` | Proxies `/api` & `/ws` to backend |
| **Backend REST Server** | `http://localhost:8081` | Spring Boot server |
| **Interactive Swagger UI** | `http://localhost:8081/swagger-ui.html` | Test all REST APIs directly in the browser |
| **OpenAPI Specification** | `http://localhost:8081/v3/api-docs` | Raw OpenAPI JSON specs |
| **Actuator Health Probe** | `http://localhost:8081/actuator/health` | Service health status |
| **H2 Database Console** | `http://localhost:8081/h2-console` | (Active in `dev` profile) |

---

## 🔑 Default Accounts (Pre-Seeded)

| Role | Username | Password | Access |
| :--- | :--- | :--- | :--- |
| **System Administrator** | `admin` | `admin123` | Full access: Admin Console, Users, Allocations, Audit Logs |
| **Citizen / General User** | `user` | `user123` | Public tracking, incident reports, user dashboard |

---

## 📡 Key API Modules

Teammates can explore and invoke all endpoints via [Swagger UI](http://localhost:8081/swagger-ui.html):

- **Authentication & Security:** `/api/auth/login`, `/api/auth/register`, `/api/auth/refresh`
- **Disaster Incident Operations:** `/api/disasters`, `/api/disasters/{id}`, `/api/disasters/public-report`
- **AI Severity Assessment & Insights:** `/api/ai/assess-severity`, `/api/ai/insights`
- **Rescue Team Coordination:** `/api/rescue-teams`, `/api/rescue-teams/dispatch`, `/api/rescue-teams/missions`
- **Hospital & Shelter Logistics:** `/api/hospitals`, `/api/shelters`, `/api/hospitals/{id}/capacity`
- **Resource & Warehouse Management:** `/api/resources`, `/api/resources/movements`, `/api/warehouses`
- **Smart Route Optimization:** `/api/routes/optimize` (Obstacle avoidance & hazard bypass)
- **Live Hazards & Satellite Feeds:** `/api/earthquakes`, `/api/nasa-firms`, `/api/air-quality`
- **Real-Time WebSocket Feeds:** `/ws` (Incident updates, team status alerts)

---

## 📁 Repository Structure

```
updated project/
├── .env.example             # Environment template with instructions (safe to commit)
├── .gitignore               # Strict gitignore covering secrets, pids, logs, builds
├── README.md                # Project documentation & team setup guide
├── backend/                 # Spring Boot 3 Java backend
│   ├── pom.xml              # Maven dependencies
│   ├── .env.example         # Backend-specific environment template
│   └── src/
│       ├── main/java/       # Business logic, Controllers, Services, Entities, AI
│       └── main/resources/  # application.properties, flyway migrations, seed data
└── frontend/                # React 18 + Vite frontend
    ├── package.json         # Node dependencies
    ├── vite.config.js       # Reverse proxy config (/api and /ws -> :8081)
    └── src/
        ├── components/      # UI components (Maps, Panels, Dashboards)
        ├── pages/           # Application views (Command Center, AI Insights, etc.)
        └── services/api.js  # Axios API client with automatic JWT bearer handling
```

