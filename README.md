# FarmInsta

# 🗂️ Project Management API

A **production-ready** REST API for project management featuring JWT Authentication, Role-Based Access Control (RBAC), secure token rotation, and full Project CRUD — built with **Node.js**, **Express.js**, and **MongoDB**.

---

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Running Locally](#running-locally)
- [Authentication Flow](#authentication-flow)
- [RBAC Permissions](#rbac-permissions)
- [API Documentation](#api-documentation)
- [Postman Testing Guide](#postman-testing-guide)
- [Deployment](#deployment)
- [Security Practices](#security-practices)

---

## ✨ Features

- **JWT Authentication** — Access token (15 min) + Refresh token (7 days) with full rotation
- **Refresh Token Rotation** — Old token invalidated on every refresh; reuse triggers full session wipe
- **Multi-device Sessions** — Multiple refresh tokens stored per user (one per device)
- **RBAC** — Three-tier role system: `USER`, `MANAGER`, `ADMIN`
- **Project CRUD** — Create, read, update, delete with ownership enforcement
- **Input Validation** — `express-validator` on every mutating endpoint
- **Centralised Error Handling** — Consistent `{ success, message }` format for all errors
- **Security Headers** — `helmet`, `cors`, bcrypt (salt rounds: 12), payload size limits
- **Pagination** — User listing supports `?page` and `?limit` query params
- **Health Check** — `GET /health` endpoint for uptime monitoring

---

## 🛠️ Tech Stack

| Layer         | Technology                          |
| ------------- | ----------------------------------- |
| Runtime       | Node.js 18+                         |
| Framework     | Express.js 4                        |
| Database      | MongoDB with Mongoose 8             |
| Auth          | jsonwebtoken, bcryptjs              |
| Validation    | express-validator                   |
| Security      | helmet, cors, cookie-parser         |
| Logging       | morgan                              |
| Dev tools     | nodemon, dotenv                     |

---

## 📁 Project Structure

```
project-management-api/
│
├── src/
│   ├── config/
│   │   ├── db.js               # MongoDB connection
│   │   └── roles.js            # ROLES enum re-export
│   │
│   ├── controllers/
│   │   ├── auth.controller.js  # HTTP layer — auth
│   │   ├── user.controller.js  # HTTP layer — users
│   │   └── project.controller.js
│   │
│   ├── middleware/
│   │   ├── auth.middleware.js  # Bearer token verification → req.user
│   │   ├── role.middleware.js  # authorize(...roles) factory
│   │   ├── validate.middleware.js  # express-validator result handler
│   │   └── error.middleware.js # 404 + centralised error handler
│   │
│   ├── models/
│   │   ├── User.js             # User schema + ROLES enum + password hashing
│   │   └── Project.js          # Project schema with owner ref
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   └── project.routes.js
│   │
│   ├── services/
│   │   ├── auth.service.js     # Register, login, refresh, logout logic
│   │   └── project.service.js  # Project CRUD + ownership enforcement
│   │
│   ├── validators/
│   │   ├── auth.validator.js   # Register, login, refresh-token rules
│   │   └── project.validator.js
│   │
│   ├── utils/
│   │   ├── ApiError.js         # Custom error class with statusCode
│   │   └── generateTokens.js   # Access + refresh token factory
│   │
│   ├── app.js                  # Express app (middleware + routes)
│   └── server.js               # Entry point + graceful shutdown
│
├── postman_collection.json
├── .env.example
├── .gitignore
└── package.json
```

---

## ⚙️ Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd project-management-api

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Fill in your values (see section below)
```

---

## 🔐 Environment Variables

Create a `.env` file in the project root:

```env
PORT=5000
NODE_ENV=development

# MongoDB Atlas connection string
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/project-management

# Use long, random secrets — generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_ACCESS_SECRET=your_super_secret_access_key_change_in_production
JWT_REFRESH_SECRET=your_super_secret_refresh_key_change_in_production

ACCESS_TOKEN_EXPIRE=15m
REFRESH_TOKEN_EXPIRE=7d

# Restrict CORS in production — set to your frontend origin
CLIENT_ORIGIN=http://localhost:3000
```

| Variable              | Description                            | Default       |
| --------------------- | -------------------------------------- | ------------- |
| `PORT`                | Server port                            | `5000`        |
| `MONGODB_URI`         | MongoDB connection string              | **Required**  |
| `JWT_ACCESS_SECRET`   | Secret for signing access tokens       | **Required**  |
| `JWT_REFRESH_SECRET`  | Secret for signing refresh tokens      | **Required**  |
| `ACCESS_TOKEN_EXPIRE` | Access token TTL                       | `15m`         |
| `REFRESH_TOKEN_EXPIRE`| Refresh token TTL                      | `7d`          |
| `CLIENT_ORIGIN`       | Allowed CORS origin                    | `*`           |

---

## ▶️ Running Locally

```bash
# Development (auto-restart with nodemon)
npm run dev

# Production
npm start
```

Server will start at: `http://localhost:5000`

Health check: `GET http://localhost:5000/health`

---

## 🔄 Authentication Flow

```
┌──────────┐                          ┌─────────────┐         ┌──────────┐
│  Client  │                          │  API Server │         │  MongoDB │
└────┬─────┘                          └──────┬──────┘         └────┬─────┘
     │                                       │                      │
     │  POST /api/auth/register              │                      │
     │──────────────────────────────────────>│                      │
     │                                       │  hash password       │
     │                                       │  create user ───────>│
     │                                       │  store refreshToken  │
     │<── { accessToken, refreshToken } ─────│                      │
     │                                       │                      │
     │  GET /api/projects                    │                      │
     │  Authorization: Bearer <accessToken>  │                      │
     │──────────────────────────────────────>│                      │
     │                                       │  verify JWT          │
     │<── { projects } ──────────────────────│                      │
     │                                       │                      │
     │  [accessToken expires after 15 min]   │                      │
     │                                       │                      │
     │  POST /api/auth/refresh-token         │                      │
     │  { refreshToken: "..." }              │                      │
     │──────────────────────────────────────>│                      │
     │                                       │  verify refresh JWT  │
     │                                       │  check token in DB ─>│
     │                                       │  rotate: old removed │
     │                                       │  new pair stored ───>│
     │<── { accessToken, refreshToken } ─────│                      │
     │                                       │                      │
     │  POST /api/auth/logout                │                      │
     │  { refreshToken: "..." }              │                      │
     │──────────────────────────────────────>│                      │
     │                                       │  remove token ──────>│
     │<── { success: true } ─────────────────│                      │
```

---

## 🛡️ RBAC Permissions

| Endpoint                      | USER | MANAGER | ADMIN |
| ----------------------------- | :--: | :-----: | :---: |
| `GET /api/users/profile`      | ✅   | ✅      | ✅    |
| `PUT /api/users/profile`      | ✅   | ✅      | ✅    |
| `GET /api/users`              | ❌   | ❌      | ✅    |
| `PATCH /api/users/:id/role`   | ❌   | ❌      | ✅    |
| `GET /api/projects`           | ✅   | ✅      | ✅    |
| `GET /api/projects/:id`       | ✅   | ✅      | ✅    |
| `POST /api/projects`          | ❌   | ✅      | ✅    |
| `PUT /api/projects/:id`       | ❌   | ✅ (own)| ✅    |
| `DELETE /api/projects/:id`    | ❌   | ❌      | ✅    |

> **MANAGER note:** Managers can only update projects they created. Attempting to update another manager's project returns `403 Forbidden`.

---

## 📖 API Documentation

### Base URL
```
http://localhost:5000/api
```

### Response Format

**Success**
```json
{
  "success": true,
  "message": "...",
  "data": { }
}
```

**Error**
```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

---

### 🔐 Auth Endpoints

#### `POST /api/auth/register`
Register a new user. Default role is `USER`.

**Request**
```json
{
  "name": "Mahendra",
  "email": "mahendra@example.com",
  "password": "password123"
}
```

**Response `201`**
```json
{
  "success": true,
  "message": "Account created successfully",
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "_id": "665abc...",
    "name": "Mahendra",
    "email": "mahendra@example.com",
    "role": "USER",
    "isActive": true,
    "createdAt": "2024-06-01T10:00:00.000Z"
  }
}
```

---

#### `POST /api/auth/login`

**Request**
```json
{
  "email": "mahendra@example.com",
  "password": "password123"
}
```

**Response `200`**
```json
{
  "success": true,
  "message": "Login successful",
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "user": { ... }
}
```

---

#### `POST /api/auth/refresh-token`

**Request**
```json
{ "refreshToken": "eyJhbGciOiJIUzI1NiIs..." }
```

**Response `200`**
```json
{
  "success": true,
  "message": "Tokens refreshed successfully",
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

---

#### `POST /api/auth/logout`

**Request**
```json
{ "refreshToken": "eyJhbGciOiJIUzI1NiIs..." }
```

**Response `200`**
```json
{ "success": true, "message": "Logged out successfully" }
```

---

### 👤 User Endpoints

All require `Authorization: Bearer <accessToken>` header.

#### `GET /api/users/profile`

**Response `200`**
```json
{
  "success": true,
  "user": {
    "_id": "665abc...",
    "name": "Mahendra",
    "email": "mahendra@example.com",
    "role": "USER"
  }
}
```

---

#### `PUT /api/users/profile`

**Request**
```json
{ "name": "Mahendra Kumar" }
```

---

#### `GET /api/users` *(ADMIN only)*

Supports `?page=1&limit=20`

**Response `200`**
```json
{
  "success": true,
  "total": 42,
  "page": 1,
  "totalPages": 3,
  "users": [ ... ]
}
```

---

#### `PATCH /api/users/:id/role` *(ADMIN only)*

**Request**
```json
{ "role": "MANAGER" }
```

---

### 📁 Project Endpoints

All require `Authorization: Bearer <accessToken>` header.

#### `GET /api/projects`

**Response `200`**
```json
{
  "success": true,
  "total": 5,
  "projects": [
    {
      "_id": "665xyz...",
      "title": "CRM System",
      "description": "Internal CRM development",
      "status": "ACTIVE",
      "owner": { "_id": "...", "name": "Mahendra", "email": "..." },
      "createdAt": "2024-06-01T10:00:00.000Z"
    }
  ]
}
```

---

#### `POST /api/projects` *(MANAGER / ADMIN)*

**Request**
```json
{
  "title": "CRM System",
  "description": "Internal CRM development for the sales team"
}
```

---

#### `PUT /api/projects/:id` *(MANAGER owner / ADMIN)*

**Request** (all fields optional)
```json
{
  "title": "CRM System v2",
  "description": "Updated description with new reporting module",
  "status": "COMPLETED"
}
```

---

#### `DELETE /api/projects/:id` *(ADMIN only)*

**Response `200`**
```json
{ "success": true, "message": "Project deleted successfully" }
```

---

### Error Codes Reference

| Code | Meaning                                       |
| ---- | --------------------------------------------- |
| 400  | Validation error / bad request                |
| 401  | Missing, invalid, or expired token            |
| 403  | Authenticated but insufficient role           |
| 404  | Resource not found                            |
| 409  | Conflict — email already exists               |
| 500  | Internal server error                         |

---

## 🧪 Postman Testing Guide

### Import Collection
1. Open Postman → **Import** → select `postman_collection.json`
2. The collection includes auto-scripts that save tokens to variables automatically

### Testing Sequence

```
Step 1  →  Register         (saves accessToken + refreshToken automatically)
Step 2  →  Login            (overwrites tokens — use this if already registered)
Step 3  →  Get My Profile   (verifies authentication works)
Step 4  →  Change role      (use ADMIN token: PATCH /api/users/:id/role → "MANAGER")
Step 5  →  Create Project   (requires MANAGER or ADMIN role)
Step 6  →  Get All Projects (any authenticated user)
Step 7  →  Update Project   (saves projectId automatically from Create response)
Step 8  →  Refresh Token    (rotates both tokens)
Step 9  →  Delete Project   (ADMIN only)
Step 10 →  Logout           (invalidates refresh token)
```

### Promote to Admin (Manual Step)

To test ADMIN endpoints, directly update the role in MongoDB Atlas or via Mongo shell:

```js
db.users.updateOne(
  { email: "mahendra@example.com" },
  { $set: { role: "ADMIN" } }
)
```

Then log in again to receive a token with the `ADMIN` role in its payload.

---

## 🚀 Deployment

### MongoDB Atlas
1. Create a free cluster at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create a database user and whitelist your server IP (`0.0.0.0/0` for Render)
3. Copy the connection string into `MONGODB_URI`

### Render (Recommended)

1. Push your code to GitHub (ensure `.env` is in `.gitignore`)
2. Go to [render.com](https://render.com) → **New Web Service**
3. Connect your GitHub repository
4. Configure:

| Setting         | Value                  |
| --------------- | ---------------------- |
| Build Command   | `npm install`          |
| Start Command   | `npm start`            |
| Environment     | `Node`                 |

5. Add all environment variables from `.env.example` in the Render dashboard
6. Deploy — Render provides a live URL like `https://your-app.onrender.com`

### Verify Deployment
```bash
curl https://your-app.onrender.com/health
```

---

## 🔒 Security Practices

| Practice                   | Implementation                                   |
| -------------------------- | ------------------------------------------------ |
| Password hashing           | bcrypt with salt rounds: 12                      |
| Password never returned    | `select: false` on schema field                  |
| Token storage              | Refresh tokens stored in DB array (per device)   |
| Token rotation             | Old refresh token invalidated on every refresh   |
| Reuse detection            | Token reuse wipes ALL sessions for that user     |
| Security headers           | `helmet` sets CSP, HSTS, X-Frame-Options, etc.   |
| Payload limit              | `express.json({ limit: '10kb' })`                |
| Input validation           | `express-validator` on all mutating endpoints    |
| CORS                       | Configurable via `CLIENT_ORIGIN` env variable    |
| Secrets in environment     | `dotenv` — never hard-coded                      |
| Graceful shutdown          | SIGTERM/SIGINT handlers with 10 s force-quit     |

---

## 📦 Submission Checklist

- [x] GitHub Repository with full source code
- [x] Live API URL (Render)
- [x] `README.md` with complete documentation
- [x] `postman_collection.json` with auto-token scripts
- [x] `.env.example` with all required variables

---

## 👨‍💻 Author

**Mahendra** — Full Stack Developer
