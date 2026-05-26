# Disaster Relief Resource Management System (DRRMS)

DRRMS is a high-performance centralized disaster relief coordination, live inventory tracking, personnel dispatch, and optimized resource allocation web portal designed as a DBMS mini-project.

## 🚀 Quickstart via Docker Compose

Spin up the entire application stack including PostgreSQL database, Node.js API backend, and Vite React frontend with a single command:

```bash
docker-compose up --build
```

### Port Mappings
* **Vite React Frontend (Nginx)**: http://localhost:3000
* **Express API Server**: http://localhost:5001
* **PostgreSQL Database**: localhost:5433 (host) / 5432 (internal)

---

## 🛠️ Local Development (Without Docker)

### 1. Database Setup
Ensure PostgreSQL is running locally on port 5432, then create a database named `drrms`.

### 2. Backend Server Setup
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create a `.env` file at `/backend/.env` with:
   ```env
   DATABASE_URL="postgresql://postgres:postgrespassword@localhost:5432/drrms?schema=public"
   JWT_SECRET="disaster_relief_super_secret_jwt_key_2026"
   PORT=5000
   ```
3. Sync the relational schema and seed test data:
   ```bash
   npx prisma migrate dev
   ```
4. Start the live-reloading developer server:
   ```bash
   npm run dev
   ```

### 3. Frontend Web App Setup
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Start the Vite developer web server:
   ```bash
   npm run dev
   ```
3. Open http://localhost:5173 inside your browser.

---

## 📄 Project Documentation & Academic Playbook

A comprehensive project report outlining the relational model, 3NF Normalization proofs, ER diagrams, triggers, and stored procedures has been pre-packaged inside [PROJECT_REPORT.md](./PROJECT_REPORT.md).

For academic evaluations, refer directly to **Section 5 (DBMS Academic Demonstration Queries)** of the report. It contains copy-pasteable PostgreSQL scripts showing:
* **8 seeded relational tables** with **10+ records** each
* Complete **CRUD** scripts
* Multi-table **JOIN** statements across 5 relations
* **Scalar** and **Correlated** subqueries
* Virtual SQL **Views** and optimization **Indexes**
* Trigger and Stored Procedure verification runs
