# SIE — Employee Management System

A full-stack employee management web application built with Angular, ASP.NET Core Web API, Entity Framework Core, and MySQL.

> **Portfolio demo:** This project was developed as an end-of-training internship project in the textile-manufacturing sector in Ksar Hellal, Tunisia. The public repository contains fictional demo identities and sample records only. It does not contain production employee records or production database exports.

## Overview

SIE (Système d'Intégration des Employés) is designed to centralize employee administration and support internal team workflows, task assignment, team management, and employee onboarding.

The project was developed in the context of an internship at **SITEX**, a textile manufacturer based in **Ksar Hellal, Tunisia**, in the Sahel region.

## Features

- JWT-based authentication and role-based access control (RBAC).
- Three application roles: **Admin**, **Manager / Responsable**, and **Employee**.
- Employee and department management.
- Dashboard with operational summaries.
- Team and reporting-line management.
- Task creation, assignment, and progress tracking.
- Employee onboarding steps and progress tracking.
- French, English, and Arabic interface support, including RTL layout.
- API validation, centralized error handling, CORS configuration, and login rate limiting.

## Demo Accounts

The application seeds fictional accounts in the local Development environment. Use these credentials after completing the setup below:

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@example.com` | `Demo@12345!` |
| Responsable / Manager | `manager@example.com` | `Demo@12345!` |
| Employee | `employee@example.com` | `Demo@12345!` |

Additional sample accounts are also created for a second manager and several employees.

**Important:** These credentials are intentionally public and are only for the fictional local demo database. Never use them in production or with real employee information.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Angular 17, TypeScript, HTML5, SCSS |
| Backend | ASP.NET Core 8 Web API, C# |
| Data access | Entity Framework Core 8, Pomelo |
| Database | MySQL 8 |
| Authentication | JWT Bearer, ASP.NET Core password hashing |
| API documentation | Swagger / OpenAPI |

## Project Structure

```text
.
├── backend/
│   └── SIE.Api/              # ASP.NET Core Web API
├── frontend/
│   └── sie-frontend/         # Angular application
├── .config/                  # Local .NET tool manifest
├── .gitignore
└── README.md
```

## Prerequisites

- .NET 8 SDK
- Node.js and npm
- MySQL 8
- .NET Entity Framework CLI (the repository includes a local tool manifest)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/7bardi/SIE-Employee-Management.git
cd SIE-Employee-Management
```

### 2. Configure the backend

Create a MySQL database for local development, then copy the example configuration:

```powershell
Copy-Item backend/SIE.Api/appsettings.example.json backend/SIE.Api/appsettings.json
```

Edit the local `appsettings.json` with your own MySQL connection details and a unique JWT signing key. This local file is intentionally excluded from Git.

### 3. Restore the .NET tools

From the repository root:

```bash
dotnet tool restore
```

### 4. Apply database migrations

```bash
cd backend/SIE.Api
dotnet ef database update
```

### 5. Run the backend

```bash
dotnet run
```

The API is configured for local development at `http://localhost:5000`. Swagger is available at `http://localhost:5000/swagger`.

### 6. Run the frontend

Open a second terminal:

```bash
cd frontend/sie-frontend
npm ci
npm start
```

Open `http://localhost:4200` in your browser.

## Demo Data and Security

- Demo users, departments, tasks, and onboarding records are fictional and seeded only in Development.
- Demo passwords are hashed by the ASP.NET Core password hasher before being stored.
- Local `appsettings.json`, environment files, build output, dependency folders, and SQL database exports are excluded from this repository.
- Never add real credentials, API keys, production data, or private company documents.
- Do not deploy the demo configuration or public demo credentials to a production environment.

## Author

**Hamza Gaddab**  
GitHub: [@7bardi](https://github.com/7bardi)

## License

This repository is shared as a portfolio and educational showcase. No license for reuse or redistribution is granted unless the author adds an explicit license.

[executed on device: DESKTOP-TD8JMQT (865db633-f4e4-46e9-802f-9f8111e52dd4)]