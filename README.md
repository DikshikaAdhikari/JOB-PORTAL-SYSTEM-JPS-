<<<<<<< HEAD
# 💼 Job Portal System (JPS)

### Connecting Talent with Opportunity 🚀

A modern, full-stack Job Portal System designed to connect job seekers with recruiters through a simple, interactive, and user-friendly platform.

JPS provides dedicated dashboards for Candidates, Recruiters, and Administrators, making job discovery, recruitment, and platform management easier.

---

## 🌟 About the Project

The **Job Portal System (JPS)** is a web-based recruitment platform where candidates can explore job opportunities, recruiters can manage job postings, and administrators can oversee platform activities.

The project focuses on secure authentication, role-based access, organized job management, and a clean user interface.


## ✨ Key Features

### 👨‍💻 Candidate
- Create an account and securely log in.
- Browse and explore job opportunities.
- View detailed job information.
- Apply for available jobs.
- Save interesting job opportunities.
- Manage personal profile information.
- Track job applications.

### 🏢 Recruiter
- Dedicated recruiter dashboard.
- Manage company information.
- Create and manage job postings.
- View and manage applications.
- Organize recruitment activities.

### 🛡️ Administrator
- Dedicated admin dashboard.
- Manage platform activities.
- Oversee users, recruiters, and candidates.
- Configure appearance and interface settings.
- Manage platform-level settings.

### 🔐 Security
- JWT-based authentication.
- Password hashing with bcrypt.
- Role-based authorization.
- Access and refresh token handling.
- Protected API routes.
- Environment-based configuration.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, bcrypt |
| Database Hosting | Supabase |
| File Uploads | Cloudinary, Multer |
| API Testing | Postman |
| Version Control | Git & GitHub |
=======
# Job Portal System (JPS)

A modern, full-stack recruitment and job application tracking platform built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Node.js**, **Express 5**, and **Prisma ORM** powered by **PostgreSQL (Supabase)**.

---

## 🌟 Key Features

### 👤 Candidate Portal
- **Job Discovery & Search**: Filter jobs by keyword, category (Engineering, Design, Product, etc.), location, and remote/hybrid work types.
- **One-Click & Modal Applications**: Submit applications with an optional cover letter and custom CV, or reuse a saved profile resume.
- **Resume & CV Management**: Private CV storage supporting PDF, DOC, and DOCX formats (up to 5 MB) with Cloudinary integration and automatic local fallback storage.
- **Application Tracking**: Real-time status tracking (`PENDING`, `REVIEWED`, `SHORTLISTED`, `ACCEPTED`, `REJECTED`) with notification badges.
- **Bookmarks & Saved Jobs**: Save interesting job openings for later review.
- **Candidate Profile**: Edit personal details, biography, contact information, and skill tags.

### 🏢 Recruiter Portal
- **Company Profile Management**: Maintain company name, description, website, and office locations.
- **Job Lifecycle Management**: Create, edit, draft, publish, and close job postings.
- **Applicant Review Pipeline**: Review applicants per job, view cover letters, download submitted CVs securely, and transition applicant statuses.
- **Automated Notifications**: In-app notifications and email alerts triggered upon applicant submissions.

### 🛡️ Admin Dashboard
- **Analytics & Platform Stats**: Real-time counters for users, jobs (open, pending, closed, draft), and applications by status.
- **User Management & Moderation**: View all platform users (candidates and recruiters), search, and modify account statuses (`ACTIVE`, `INACTIVE`, `BANNED`).
- **Company Directory**: Inspect all registered companies, associated recruiters, and posting counts.
- **Appearance & Customization**: Configure theme modes, primary and accent colors, font families, and interface density with immediate live preview and database persistence.

### 🔒 Core System & Security
- **Authentication**: Stateless JWT architecture with access tokens (15m expiry) and refresh tokens (7d expiry) with seamless silent token rotation.
- **Dual-Storage CV Service**: Uses Cloudinary for secure cloud document hosting, with transparent local filesystem fallback when cloud credentials are not supplied.
- **Transactional Notifications**: Dual notification engine delivering in-app alerts and optional SMTP/Gmail notifications without blocking application flows.
- **Security Protections**: Configurable CORS origin whitelist, strict request payload limits (1 MB), secure HTTP response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), and complete error sanitization.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons |
| **Backend** | Node.js (ESM), Express 5, TypeScript, Prisma ORM 7, PostgreSQL (Supabase) |
| **File Storage** | Cloudinary SDK (Raw resource upload with signed URLs) + Local filesystem fallback |
| **Email Service** | Nodemailer (Gmail / SMTP transport) |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), `bcrypt` password hashing |

---
>>>>>>> c4780da (Update JPS features and dashboards)

## 📁 Project Structure

```text
<<<<<<< HEAD
JOB-PORTAL-SYSTEM-JPS/
│
├── agent/
│   ├── feature/
│   └── rules/
│
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   │
│   └── src/
│       ├── config/
│       ├── generated/
│       ├── middleware/
│       ├── modules/
│       ├── prisma/
│       ├── routes/
│       ├── types/
│       └── utils/
│
├── client/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── context/
│       ├── lib/
│       └── pages/
│
└── README.md
```

## ⚙️ Getting Started

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/DikshikaAdhikari/JOB-PORTAL-SYSTEM-JPS-.git
```

```bash
cd JOB-PORTAL-SYSTEM-JPS-
```

### 2. Backend Setup

```bash
cd backend
pnpm install
```

Create a `.env` file inside the `backend` folder using `.env.example` as a reference.

Configure your environment variables:

```env
DATABASE_URL="your_postgresql_connection_string"
PORT=5000
CLIENT_URL="http://localhost:5173"

JWT_SECRET="your_access_token_secret"
JWT_EXPIRES_IN="15m"

JWT_REFRESH_SECRET="your_refresh_token_secret"
JWT_REFRESH_EXPIRES_IN="7d"

ADMIN_EMAIL="your_admin_email"
ADMIN_PASSWORD="your_secure_admin_password"
```

Start the backend:

```bash
pnpm dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd client
pnpm install
pnpm dev
```

Open the local frontend URL displayed in your terminal.

> **Important:** Configure your database, JWT secrets, Cloudinary credentials, and other required environment variables before running the application. Never commit your actual `.env` files or passwords.


## 🔑 User Roles

| Role | Access |
|---|---|
| Candidate | Explore jobs and manage applications |
| Recruiter | Manage job postings and applications |
| Admin | Manage and configure the platform |


## 🎯 Project Goals

- Build a practical full-stack recruitment platform.
- Implement secure authentication and authorization.
- Develop role-based dashboards.
- Practice REST API development.
- Work with PostgreSQL and Prisma ORM.
- Improve frontend design and user experience.
- Understand real-world application architecture.


## 🚧 Development Status

**Currently under development.**

New features, improvements, testing, and UI enhancements are being implemented as the project progresses.

## 👩‍💻 Developer

**Dikshika Adhikari**

Full-Stack Developer | MERN Stack | JavaScript | AI Integrations

- GitHub: [@DikshikaAdhikari](https://github.com/DikshikaAdhikari)
- LinkedIn: [Connect with me](https://www.linkedin.com/in/dikshika-adhikari-66857b411/)

## 🤝 Contributions

Suggestions, feedback, and contributions are welcome!

If you find an issue or have an idea to improve the project, feel free to open an issue or submit a pull request.

## ⭐ Support

If you like this project, consider giving it a ⭐ on GitHub!

---

<p align="center">
  **Built with 💙 and dedication by Dikshika Adhikari**
</p>
=======
jps-folder/
├── .env.example              # Root reference environment template
├── .gitignore                # Workspace gitignore (protects secrets, uploads, node_modules)
├── package.json              # Monorepo root build & dev scripts
├── README.md                 # Project documentation
│
├── backend/                  # Express REST API & Database layer
│   ├── .env.example          # Backend environment template
│   ├── .gitignore            # Backend gitignore
│   ├── package.json          # Backend dependencies & scripts
│   ├── tsconfig.json         # TypeScript configuration
│   ├── prisma/               # Prisma schema & database migrations
│   │   ├── schema.prisma     # Prisma database schema definition
│   │   └── migrations/       # SQL migration history
│   └── src/
│       ├── config/           # Database (PrismaPg) & environment validation
│       ├── middleware/       # Auth (JWT validation & role guards), upload (Multer)
│       ├── modules/          # Domain routes & controllers:
│       │   ├── admin/        # Admin stats & user moderation
│       │   ├── applications/ # Application submission, review & status updates
│       │   ├── auth/         # Register, login, refresh, logout
│       │   ├── candidates/   # Candidate profile & CV management
│       │   ├── companies/    # Company profile management
│       │   ├── jobs/         # Public & recruiter job operations
│       │   ├── notifications/# User notification feed & mark-read
│       │   └── settings/     # Global system appearance settings
│       ├── services/         # Cloudinary, Mail (SMTP), Notification dispatcher
│       ├── utils/            # Token signing/verification, validation helpers
│       ├── prisma/seed.ts    # Initial admin seeding script
│       └── server.ts         # Express application entry point
│
└── client/                   # React frontend application
    ├── .env.example          # Frontend environment template
    ├── .gitignore            # Frontend gitignore
    ├── index.html            # Single page application entry HTML
    ├── package.json          # Frontend dependencies & scripts
    ├── vite.config.ts        # Vite configuration with proxy to backend
    └── src/
        ├── components/       # Reusable UI components & modals (Navbar, Modals, etc.)
        ├── context/          # Appearance & theme context provider
        ├── lib/              # API client, route guards, CV & notification helpers
        ├── pages/            # View pages (Home, FindJobs, Dashboards, Auth, Notifications)
        └── App.tsx           # Main application router & state coordinator
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm** or **pnpm**
- **PostgreSQL Database**: Local PostgreSQL instance or a free [Supabase](https://supabase.com) project

---

### 1. Clone & Install Dependencies

From the repository root:

```bash
# Install backend dependencies
cd backend
npm install

# Install client dependencies
cd ../client
npm install

# Return to root
cd ..
```

---

### 2. Configure Environment Variables

#### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your actual settings:

```env
# Supabase / PostgreSQL database connection string
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.YOUR_HOST.supabase.co:5432/postgres"

PORT=5000
CLIENT_URL=http://localhost:5173

# Generate two different secrets: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=your_long_random_jwt_access_secret_min_32_chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_different_long_random_jwt_refresh_secret_min_32_chars
JWT_REFRESH_EXPIRES_IN=7d

# Initial Admin account created by the seed script (min 12 chars password)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_secure_admin_password_12_chars

# Optional: Cloudinary credentials (if empty, CVs are stored safely in local uploads/cvs/)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Optional: Gmail / SMTP settings (if empty, email dispatch is safely skipped)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
MAIL_FROM="Job Portal System <noreply@example.com>"
```

#### Frontend (`client/.env`)
In development, the Vite server automatically proxies requests starting with `/api` to `http://localhost:5000`. No `.env` is required for local development.

For production or distinct deployment domains, copy `client/.env.example` to `client/.env`:
```env
VITE_API_URL=https://api.yourdomain.com/api
```

---

### 3. Database Initialization & Seeding

Generate the Prisma client, synchronize the schema, and seed the initial administrator user:

```bash
# Validate Prisma schema
npm --prefix backend run prisma:validate

# Generate Prisma Client
npm --prefix backend run prisma:generate

# Push schema to database (if setting up fresh DB)
npm --prefix backend run prisma:push

# Seed the administrator account
npm --prefix backend run seed
```

---

### 4. Running the Development Servers

You can start both backend and frontend from the root:

```bash
# Terminal 1: Start Backend API (runs on http://localhost:5000)
npm run dev:backend

# Terminal 2: Start Client (runs on http://localhost:5173)
npm run dev:client
```

Open `http://localhost:5173` in your browser.

---

### 5. Production Build

To test and compile production bundles for both backend and client:

```bash
# Builds both backend (tsc) and client (tsc -b && vite build)
npm run build
```

To run the compiled backend server:
```bash
npm run start:backend
```

---

## 📡 REST API Reference Summary

| Endpoint | Method | Auth / Role | Description |
|---|---|---|---|
| `/api/health` | GET | Public | Healthcheck endpoint |
| `/api/auth/register` | POST | Public | Register Candidate or Recruiter |
| `/api/auth/login` | POST | Public | Authenticate user and receive JWT tokens |
| `/api/auth/refresh` | POST | Public | Refresh expired access token |
| `/api/auth/logout` | POST | Authenticated | Invalidate local session |
| `/api/jobs` | GET | Public | Search & list open jobs |
| `/api/jobs/:id` | GET | Public | View individual job details |
| `/api/jobs` | POST | Recruiter | Post a new job |
| `/api/jobs/:id` | PATCH | Recruiter / Admin | Edit job posting or status |
| `/api/jobs/saved/my` | GET | Candidate | Get bookmarked jobs |
| `/api/jobs/:id/save` | POST | Candidate | Toggle job bookmark |
| `/api/applications` | POST | Candidate | Submit job application (with CV upload) |
| `/api/applications/me` | GET | Candidate | Candidate's application history |
| `/api/applications/job/:jobId` | GET | Recruiter / Admin | View applicants for a specific job |
| `/api/applications/:id/status` | PATCH | Recruiter / Admin | Update application status |
| `/api/applications/:id/cv` | GET | Authorized | Get secure signed link to applicant CV |
| `/api/candidates/me` | GET | Candidate | Get candidate profile |
| `/api/candidates/me` | PATCH | Candidate | Update candidate profile details |
| `/api/candidates/me/resume` | POST | Candidate | Upload or replace default CV |
| `/api/candidates/me/resume` | GET | Candidate | Get signed link to candidate's own CV |
| `/api/candidates/me/resume` | DELETE | Candidate | Remove candidate's default CV |
| `/api/recruiters/me` | GET | Recruiter | Get recruiter & company profile |
| `/api/recruiters/me` | PATCH | Recruiter | Update recruiter profile |
| `/api/companies/:id` | PATCH | Recruiter / Admin | Update company profile information |
| `/api/notifications` | GET | Authenticated | Get notifications feed & unread counter |
| `/api/notifications/:id/read` | PATCH | Authenticated | Mark notification as read |
| `/api/notifications/read-all` | PATCH | Authenticated | Mark all notifications as read |
| `/api/admin/stats` | GET | Admin | Retrieve aggregate platform statistics |
| `/api/admin/users` | GET | Admin | Paginated list of users |
| `/api/admin/users/:id/status` | PATCH | Admin | Update user status (`ACTIVE`, `INACTIVE`, `BANNED`) |
| `/api/admin/companies` | GET | Admin | List all registered companies & job counts |
| `/api/settings/appearance` | GET | Public | Retrieve active UI appearance settings |
| `/api/settings/appearance` | PUT | Admin | Update system-wide appearance settings |

---

## 🛡️ Security & Privacy Notice
- Never commit `.env` or `.env.*` files. All secret templates are maintained in `.env.example`.
- Uploaded candidate resumes are stored securely with randomized unique identifiers; direct local file downloads require authorized routes or signed cloud delivery.
- Administrator passwords must be at least 12 characters long and set via environment variables.

---

## 📄 License
This project is licensed under the ISC License.
>>>>>>> c4780da (Update JPS features and dashboards)
