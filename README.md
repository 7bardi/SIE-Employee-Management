# SIE-Employee-Management
A web-based Employee Management System built with Angular, ASP.NET Core Web API, and MySQL, featuring secure authentication, role-based access control, and employee management.
# SIE – Employee Management System

A web-based Employee Management System developed to simplify employee administration and improve internal management processes.

## 📌 Project Overview

SIE (Système d'Intégration des Employés) is a web application designed to centralize employee information and provide an organized environment for managing employee-related operations.

The application follows a client-server architecture, with an Angular frontend, an ASP.NET Core Web API backend, and a MySQL database.

## ✨ Main Features

- Secure user authentication.
- JWT-based authentication.
- Role-Based Access Control (RBAC).
- User roles: Admin, Responsable, and Employé.
- Employee management.
- Centralized employee information.
- Web-based administrative interface.

## 🛠️ Technologies Used

### Frontend
- Angular
- TypeScript
- HTML5
- SCSS

### Backend
- ASP.NET Core Web API (.NET 8)
- Entity Framework Core 8
- Pomelo MySQL Provider

### Database
- MySQL

### Security
- JWT Bearer Authentication
- PBKDF2 Password Hashing
- Role-Based Access Control

## 🏗️ Project Architecture

The project is organized into two main parts:

- `frontend/sie-frontend` – Angular frontend application.
- `backend` – ASP.NET Core Web API application.

The backend communicates with the MySQL database through Entity Framework Core.

## 🚀 Getting Started

### Prerequisites

Make sure you have installed:

- .NET 8 SDK
- Node.js and npm
- Angular CLI
- MySQL Server

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/SIE-Employee-Management-System.git
```

```bash
cd SIE-Employee-Management-System
```

### 2. Configure the database

Create a MySQL database for the application.

Update the backend database connection string using your own local configuration.

**Important:** Never commit database passwords or private credentials.

### 3. Run the backend

Navigate to the ASP.NET Core backend project directory:

```bash
cd backend
```

Restore dependencies:

```bash
dotnet restore
```

Apply Entity Framework migrations:

```bash
dotnet ef database update
```

Run the API:

```bash
dotnet run
```

### 4. Run the frontend

Open another terminal:

```bash
cd frontend/sie-frontend
```

Install dependencies:

```bash
npm install
```

Start the Angular application:

```bash
ng serve
```

Open the application in your browser:

```text
http://localhost:4200
```

**Note:** Adjust the backend directory and configuration commands according to the final repository structure.

## 📷 Screenshots

Screenshots of the application will be added here.

- Login Page
- Admin Dashboard
- Employee Management Interface
- User Management Interface

## 👨‍💻 Project Information

**Project:** SIE – Système d'Intégration des Employés

**Type:** Web Application

**Development:** Frontend & Backend

**Purpose:** Employee management and administrative operations.

## 📄 License

This project is shared for portfolio and educational purposes. No license for reuse or redistribution is granted unless explicitly specified by the author.
