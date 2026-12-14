# 🚨 CrisisConnect AI
### AI-Powered Emergency Response & Disaster Management Platform

CrisisConnect AI is a full-stack emergency response and disaster management platform designed to streamline incident reporting, improve emergency coordination, and support faster response operations.

The platform connects citizens, emergency responders, and administrators through a centralized system featuring AI-assisted incident classification, real-time incident tracking, role-based access control, and incident management.

---

## 📌 Project Overview

During emergencies and disasters, delayed reporting, fragmented communication, and inefficient coordination can affect response effectiveness.

CrisisConnect AI addresses these challenges through a centralized digital platform where citizens can report emergencies, responders can manage assigned incidents, and administrators can monitor and coordinate overall operations.

The system combines modern web technologies with AI-assisted classification to make emergency management more organized, accessible, and efficient.

## ✨ Key Features

### 👤 User Authentication & Management
- Secure user registration and login.
- Email verification using OTP.
- Password reset functionality.
- JWT-based authentication.
- Role-based access control (RBAC).
- User profile and session management.

### 🚨 Incident Reporting & Management
- Report emergencies through an interactive interface.
- Select incident categories and severity levels.
- Add incident descriptions and supporting evidence.
- Capture incident locations using an interactive map.
- Track incident status and reporting history.
- Manage incident assignments and resolution workflows.

### 🤖 AI-Powered Incident Classification
- AI-assisted incident categorization.
- Supports Gemini and OpenAI integrations.
- Keyword-based fallback classification.
- Helps organize incoming emergency reports.

### 🛡️ Responder Dashboard
- View and manage assigned incidents.
- Update incident progress and status.
- Track ongoing and resolved emergencies.

### ⚙️ Admin Dashboard
- Centralized administrative dashboard.
- User management and CRUD operations.
- Incident monitoring and management.
- Administrative control over platform activities.

### 📩 Contact & Communication
- Contact form for user queries.
- Email integration using Nodemailer.
- Welcome email and OTP-based communication.

---

## 🏗️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| AI Integration | Google Gemini API, OpenAI API |
| Maps | Leaflet, OpenStreetMap |
| Email Service | Nodemailer |
| File Uploads | Multer |
| Testing | Jest, Supertest, MongoMemoryServer |
| Version Control | Git, GitHub |

---

## 🏛️ System Architecture

CrisisConnect AI follows a client-server architecture.

1. **Frontend:** Provides interfaces for citizens, responders, and administrators.
2. **Backend:** Handles API requests, authentication, business logic, and incident workflows.
3. **Database:** MongoDB stores user accounts, incidents, and contact messages.
4. **AI Service:** Assists in classifying reported incidents.
5. **External Services:** Integrates mapping, email, and AI services.

---

## 🔄 Application Workflow

1. A citizen registers or logs into the platform.
2. The citizen submits an emergency report with incident details and location.
3. The backend validates the request and processes the incident.
4. AI-assisted classification helps categorize the reported emergency.
5. The incident is stored in MongoDB.
6. Responders and administrators manage the incident through their respective dashboards.
7. Incident status is updated throughout the response process.

---

## 🗂️ Database Design

The application uses MongoDB Atlas with the following primary collections:

- **Users:** Stores account details, authentication information, and user roles.
- **Incidents:** Stores emergency reports, locations, severity, assignments, and status history.
- **ContactMessages:** Stores contact form submissions.

---

## 🔐 Security Implementation

- JWT-based authentication.
- Password hashing using bcryptjs.
- Role-based route authorization.
- Protected backend endpoints.
- Environment variables for sensitive configuration.
- Session revocation through token versioning.

---

## 🧪 Testing & Validation

The project includes automated backend testing using:

- Jest
- Supertest
- MongoMemoryServer

The incident integration test suite has successfully passed **5 out of 5 tests** in the reported test run.

Frontend quality checks include Oxlint and a Vite production build.

---

## 🚀 Getting Started

### Prerequisites

- Node.js and npm
- MongoDB Atlas account or MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Jasnoor2409/CrisisConnect-AI.git
cd CrisisConnect-AI
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference and configure the required environment variables.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email
SMTP_PASS=your_email_app_password

GEMINI_API_KEY=your_gemini_api_key
```

Configure the AI provider according to the integration you intend to use.

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

---

## 📡 API Modules

The backend provides REST API modules for:

| Module | Base Route | Purpose |
|---|---|---|
| Authentication | `/api/auth` | Registration, login, OTP and profile operations |
| Incidents | `/api/incidents` | Incident reporting and management |
| Administration | `/api/admin` | Administrative operations |
| Contact | `/api/contact` | Contact form submissions |

---

## 📸 Project Documentation & Presentation

### BEE Final Project Presentation

The final project presentation covers the project introduction, problem statement, proposed solution, system architecture, technology stack, database design, REST API implementation, authentication, testing, deployment, and future scope.

📊 **[View CrisisConnect AI – BEE Final Project Presentation](docs/CrisisConnect_AI_BEE_Final_Presentation.pptx)**

---

## 🔮 Future Scope

- Integration with additional emergency service providers.
- Real-time notifications and communication.
- Advanced AI-based emergency prioritization.
- Live responder location tracking.
- Analytics and disaster trend visualization.
- Cloud deployment and scalability improvements.

---

## 👩‍💻 Team Members

| Name | University ID |
|---|---|
| Jasnoor Kaur | 2410998539 |
| Kaashvi Sharma | 2410998542 |

**Course:** Back End Engineering (24CAI0303)  
**Institution:** Chitkara University, Punjab

---

## 📄 License

This project was developed for academic purposes as part of the Back End Engineering course.

---

<p align="center">
  <b>Built with dedication to make emergency response more connected, coordinated, and accessible.</b>
  <br/>
  🚨 CrisisConnect AI
</p>
