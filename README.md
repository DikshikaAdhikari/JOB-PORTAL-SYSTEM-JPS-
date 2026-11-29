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

## 📁 Project Structure

```text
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
