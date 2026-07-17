<div align="center">

# 🏥 MediMeet

### Full Stack Doctors Appointment App with Video Call

[![Next.js](https://img.shields.io/badge/Next.js-15.3.4-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma)](https://www.prisma.io/)
[![Clerk](https://img.shields.io/badge/Clerk-Auth-6C47FF?style=for-the-badge&logo=clerk)](https://clerk.com/)

A modern, production-ready telemedicine platform built with the latest web technologies. Patients can browse verified doctors, book appointments, and consult via live video calls — all in one seamless experience.

</div>

---

## 📋 Table of Contents

- [🏥 MediMeet](#-medimeet)
    - [Full Stack Doctors Appointment App with Video Call](#full-stack-doctors-appointment-app-with-video-call)
  - [📋 Table of Contents](#-table-of-contents)
  - [✨ Features](#-features)
    - [For Patients](#for-patients)
    - [For Doctors](#for-doctors)
    - [For Admins](#for-admins)
  - [🛠 Tech Stack](#-tech-stack)
  - [📁 Project Structure](#-project-structure)
  - [🗄 Database Schema](#-database-schema)
    - [Roles \& Statuses](#roles--statuses)
  - [🚀 Getting Started](#-getting-started)
    - [Prerequisites](#prerequisites)
    - [Installation](#installation)
  - [🔐 Environment Variables](#-environment-variables)
  - [🔄 Key Workflows](#-key-workflows)
    - [New User Onboarding](#new-user-onboarding)
    - [Booking an Appointment](#booking-an-appointment)
    - [Video Consultation](#video-consultation)
    - [Doctor Payout](#doctor-payout)
  - [💳 Subscription \& Credits](#-subscription--credits)
  - [🎥 Video Consultation](#-video-consultation)
  - [🌐 Deployment](#-deployment)
  - [📜 Scripts](#-scripts)
  - [🤝 Contributing](#-contributing)
  - [📄 License](#-license)

---

## ✨ Features

### For Patients
- 🔐 **Secure Authentication** — Sign up / sign in via Clerk (email, OAuth)
- 🩺 **Browse Doctors** — Filter verified doctors by medical specialty
- 📅 **Book Appointments** — Select available time slots and confirm bookings
- 💳 **Credit-Based System** — Purchase credit plans to book consultations
- 🎥 **Video Consultations** — Join live video calls powered by Vonage
- 📋 **Appointment Management** — View, cancel, or add notes to appointments

### For Doctors
- ✅ **Verification Flow** — Submit credentials and get approved by admin
- 🗓️ **Set Availability** — Define working hours and open time slots
- 📊 **Dashboard** — View upcoming appointments and patient details
- 💰 **Earnings & Payouts** — Track earnings and request payouts
- 📝 **Appointment Notes** — Add clinical notes per consultation
- ✔️ **Mark as Complete** — Close completed appointments

### For Admins
- 🛡️ **Doctor Verification** — Approve or reject doctor applications
- 👥 **Doctor Management** — View all verified doctors on the platform
- 💸 **Payout Processing** — Review and process doctor payout requests
- ⚙️ **Credit Adjustments** — Manually adjust user credit balances

---

## 🛠 Tech Stack

| Category | Technology |
|---|---|
| **Framework** | [Next.js 15](https://nextjs.org/) with App Router & Turbopack |
| **UI Library** | [React 19](https://react.dev/) |
| **Styling** | [Tailwind CSS 4](https://tailwindcss.com/) |
| **Components** | [shadcn/ui](https://ui.shadcn.com/) (New York style) |
| **Icons** | [Lucide React](https://lucide.dev/) |
| **Authentication** | [Clerk](https://clerk.com/) |
| **Database** | [PostgreSQL](https://www.postgresql.org/) via [NeonDB](https://neon.tech/) |
| **ORM** | [Prisma 6](https://www.prisma.io/) |
| **Video Calls** | [Vonage Video API](https://www.vonage.com/communications-apis/video/) |
| **Forms** | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) |
| **Toasts** | [Sonner](https://sonner.emilkowal.ski/) |
| **Date Utils** | [date-fns](https://date-fns.org/) |
| **Themes** | [next-themes](https://github.com/pacocoursey/next-themes) |

---

## 📁 Project Structure

```
medimeet/
├── app/
│   ├── (auth)/                  # Public auth routes
│   │   ├── sign-in/             # Clerk sign-in page
│   │   └── sign-up/             # Clerk sign-up page
│   ├── (main)/                  # Protected application routes
│   │   ├── admin/               # Admin dashboard
│   │   ├── appointments/        # Patient appointments list
│   │   ├── doctor/              # Doctor dashboard & availability
│   │   ├── doctors/             # Browse doctors by specialty
│   │   ├── onboarding/          # Role selection (Patient / Doctor)
│   │   ├── pricing/             # Subscription plans
│   │   └── video-call/          # Live video consultation
│   ├── globals.css              # Global styles
│   ├── layout.js                # Root layout
│   └── page.jsx                 # Landing page
├── actions/                     # Next.js server actions
│   ├── appointments.js          # Booking, cancellation, notes
│   ├── doctor.js                # Availability, profile, earnings
│   ├── admin.js                 # Verification & payout management
│   ├── credits.js               # Credit allocation & deduction
│   ├── doctors-listing.js       # Fetch doctors by specialty
│   ├── patient.js               # Patient profile
│   ├── onboarding.js            # Role assignment
│   └── payout.js                # Payout requests & processing
├── components/
│   ├── ui/                      # shadcn/ui base components
│   ├── header.jsx               # App navigation bar
│   ├── pricing.jsx              # Credit plan cards
│   ├── appointment-card.jsx     # Appointment display card
│   └── theme-provider.jsx       # Dark / light mode
├── hooks/
│   └── use-fetch.js             # Generic async data-fetching hook
├── lib/
│   ├── prisma.js                # Prisma client singleton
│   ├── checkUser.js             # Clerk → DB user sync
│   ├── schema.js                # Zod validation schemas
│   ├── utils.js                 # cn() utility
│   ├── data.js                  # Static content (features, FAQs)
│   └── specialities.js          # Medical specialty list
├── prisma/
│   ├── schema.prisma            # Database models
│   └── migrations/              # Prisma migration history
├── middleware.js                # Clerk auth route protection
├── next.config.mjs              # Next.js configuration
└── components.json              # shadcn/ui configuration
```

---

## 🗄 Database Schema

```
User ──────────────── Appointment ─────── Availability
 │                         │
 │ (PATIENT/DOCTOR/ADMIN)  │ (session, token, notes)
 │
 ├── CreditTransaction      ── Payout
```

### Roles & Statuses

| Enum | Values |
|---|---|
| `UserRole` | `UNASSIGNED`, `PATIENT`, `DOCTOR`, `ADMIN` |
| `VerificationStatus` | `PENDING`, `VERIFIED`, `REJECTED` |
| `AppointmentStatus` | `SCHEDULED`, `COMPLETED`, `CANCELLED` |
| `SlotStatus` | `AVAILABLE`, `BOOKED`, `BLOCKED` |
| `TransactionType` | `CREDIT_PURCHASE`, `APPOINTMENT_DEDUCTION`, `ADMIN_ADJUSTMENT` |
| `PayoutStatus` | `PENDING`, `COMPLETED` |

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- A [NeonDB](https://neon.tech/) PostgreSQL database
- A [Clerk](https://clerk.com/) application
- A [Vonage](https://www.vonage.com/) Video API application

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/Yash-Padme/Medi_Meet.git
   cd Medi_Meet
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   Create a `.env` file in the project root (see [Environment Variables](#-environment-variables)).

4. **Run Prisma migrations**

   ```bash
   npx prisma migrate dev
   ```

5. **Start the development server**

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔐 Environment Variables

Create a `.env` file in the root of the project and add the following variables:

<!-- ```env
# Database (NeonDB PostgreSQL)
DATABASE_URL="postgresql://user:password@host/dbname?sslmode=require"

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Vonage Video API
VONAGE_APPLICATION_ID=your-vonage-app-id
VONAGE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
``` -->

---

## 🔄 Key Workflows

### New User Onboarding

```
Sign Up (Clerk) → Auto-created in DB → /onboarding → Select Role
                                                         ├── Patient → Browse doctors
                                                         └── Doctor → Submit credentials → Admin review → Verified
```

### Booking an Appointment

```
Browse Doctors → Select Specialty → View Doctor Profile
→ Choose Available Slot → Confirm Booking (2 credits deducted)
→ Appointment Created with Vonage Session ID & Token
```

### Video Consultation

```
Appointment Time → Join Video Call → Vonage Video Session
→ Doctor marks Complete / Patient adds notes / Either side cancels
```

### Doctor Payout

```
Doctor earns 8 credits per completed session (platform keeps 2)
→ Request Payout → Admin reviews → Processed
```

---

## 💳 Subscription & Credits

| Plan | Credits | Cost |
|---|---|---|
| **Free** | 2 credits (one-time) | $0 |
| **Standard** | 10 credits / month | Paid |
| **Premium** | 24 credits / month | Paid |

- Each appointment costs **2 credits**
- Unused credits carry over month-to-month
- Doctors earn **8 credits** per completed consultation (platform fee: 2 credits)

---

## 🎥 Video Consultation

MediMeet uses the **Vonage Video API** (formerly TokBox/OpenTok) for peer-to-peer video calls:

1. A Vonage **Session** is created when an appointment is booked
2. A unique **Token** is issued for each participant (doctor and patient)
3. Both parties join the same session at consultation time
4. Sessions are secured and expire after the appointment window

---

## 🌐 Deployment

The application is optimized for deployment on [Vercel](https://vercel.com/):

1. Push your code to GitHub
2. Import the repository into Vercel
3. Add all [environment variables](#-environment-variables) in the Vercel dashboard
4. Deploy — Vercel handles the build and serverless functions automatically

For the database, [NeonDB](https://neon.tech/) is serverless and Vercel-native, making it an ideal companion for this stack.

---

## 📜 Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server with Turbopack |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |
| `npx prisma studio` | Open Prisma Studio (DB GUI) |
| `npx prisma migrate dev` | Apply pending migrations |

---

## 🤝 Contributing

Contributions are welcome! Please open an issue or submit a pull request.

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

<div align="center">

Built with ❤️ using Next.js 15, React 19, and modern web technologies.

</div>
