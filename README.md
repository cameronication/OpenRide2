# OpenRide 🚗

**A peer-to-peer ride sharing platform that connects volunteer drivers with riders through secure access codes and intelligent scheduling.**

![OpenRide Platform](./generated-icon.png)

## ✨ Features

### 🔐 Authentication & Profile Management
- **Firebase Authentication** with email/password signup
- **Streamlined onboarding** - collect name during signup, phone number in one quick step
- **Secure profile management** with editable user information
- **Role-based access** - seamless switching between Driver and Rider modes

### 🚙 Driver Features
- **Unique driver codes** - 8-character codes for secure ride requests
- **Smart availability toggle** - "Accepting Rides" / "Not Accepting Rides" status
- **Weekly schedule management** - set availability by day with custom time slots
- **Real-time ride requests** - accept, decline, or manage incoming requests
- **4-stage ride workflow** - Accepted → On Their Way → Ride in Progress → Completed
- **Ride history tracking** - complete history of all completed rides

### 🧑‍🤝‍🧑 Rider Features
- **Code-based booking** - request rides using driver access codes
- **Address validation** - integrated geocoding ensures accurate pickup/dropoff locations
- **Schedule-aware requests** - real-time availability checking with visual feedback
- **Smart submit controls** - disabled buttons with descriptive text when drivers unavailable
- **Active ride tracking** - monitor ride status from request to completion
- **Saved drivers** - quickly access frequently used drivers
- **Call driver functionality** - direct communication during active rides

### 📊 Real-Time Features
- **Live availability checking** - validates driver schedule and manual availability
- **Dynamic status updates** - real-time ride progress tracking
- **Schedule validation** - prevents requests during driver unavailable hours
- **Persistent role state** - maintains Rider/Driver preference across sessions

## 🛠 Tech Stack

### Frontend
- **React 18** with TypeScript
- **Wouter** for client-side routing
- **Tailwind CSS** + **shadcn/ui** components
- **TanStack React Query** for server state management
- **Vite** for development and build tooling

### Backend
- **Node.js** + **Express.js** with TypeScript
- **Firebase Admin SDK** for authentication
- **Drizzle ORM** with PostgreSQL
- **OpenRouteService API** for geocoding

### Database
- **PostgreSQL** (Neon Database)
- **Complete schema** for users, drivers, schedules, and ride requests
- **Optimized queries** with proper indexing and relationships

### Development
- **TypeScript** throughout the stack
- **ESLint** + **Prettier** for code quality
- **Hot module replacement** during development
- **Production-ready** build configuration

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- PostgreSQL database (or Neon Database account)
- Firebase project with Authentication enabled
- OpenRouteService API key

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/openride-rideshare-app.git
cd openride-rideshare-app
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
Create environment variables for:
```
DATABASE_URL=your_postgresql_connection_string
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
OPENROUTESERVICE_API_KEY=your_openrouteservice_key
```

4. **Set up the database**
```bash
npm run db:push
```

5. **Start the development server**
```bash
npm run dev
```

6. **Open your browser**
Navigate to `http://localhost:5000`

## 📱 How It Works

### For Drivers
1. **Sign up** with email and password, add phone number
2. **Create driver profile** - system generates unique 8-character code
3. **Set weekly schedule** - configure available days and time slots
4. **Toggle availability** - control when you're accepting new rides
5. **Manage requests** - accept/decline incoming ride requests
6. **Complete rides** - follow 4-stage workflow to completion

### For Riders
1. **Sign up** with email and password, add phone number
2. **Find drivers** - use driver codes to access specific drivers
3. **Request rides** - enter pickup/dropoff with date/time
4. **Real-time validation** - system checks driver availability
5. **Track rides** - monitor progress from request to completion
6. **Call drivers** - direct communication during active rides

## 🏗 Architecture

### Project Structure
```
├── client/          # React frontend application
├── server/          # Express.js backend application
├── shared/          # Shared TypeScript types and schemas
├── USER_MANUAL.md   # Comprehensive user documentation
└── replit.md        # Technical architecture details
```

### Key Design Decisions
- **Firebase Authentication** for secure, scalable user management
- **Code-based discovery** ensures privacy and controlled access
- **Schedule-only availability** - no complex online/offline tracking
- **Single active ride limit** prevents driver overcommitment
- **Real-time validation** provides excellent user experience
- **Complete audit trail** with comprehensive ride history

## 📊 Database Schema

### Core Tables
- **Users** - Profile information with Firebase integration
- **Drivers** - Driver profiles with unique access codes
- **Driver Schedules** - Weekly availability patterns
- **Ride Requests** - Complete ride lifecycle management
- **Saved Drivers** - Rider preferences for quick access

### Relationships
- Users ↔ Drivers (1:1)
- Drivers ↔ Schedules (1:many) 
- Drivers ↔ Ride Requests (1:many)
- Users ↔ Ride Requests (1:many as riders)
- Users ↔ Saved Drivers (many:many)

## 🔒 Security Features

- **Firebase Admin SDK** verification for all protected routes
- **Bearer token authentication** with automatic token refresh
- **Input validation** using Zod schemas throughout
- **SQL injection protection** via Drizzle ORM
- **CORS configuration** for production deployment
- **Phone number verification** for safety communication

## 🚀 Deployment

The application is ready for deployment on platforms like:
- **Replit Deployments** (recommended)
- **Vercel** or **Netlify** (frontend)
- **Railway** or **Heroku** (backend)
- **Neon Database** (managed PostgreSQL)

All environment variables are properly configured for production scaling.

## 📖 Documentation

- **[User Manual](./USER_MANUAL.md)** - Complete guide for drivers and riders
- **[Technical Architecture](./replit.md)** - Detailed system documentation
- **API Documentation** - Inline code documentation throughout

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Firebase** for authentication infrastructure
- **Neon Database** for serverless PostgreSQL
- **OpenRouteService** for geocoding and routing
- **shadcn/ui** for beautiful, accessible components
- **Replit** for development and deployment platform

---

**Built with ❤️ for safer, community-driven transportation**

For questions or support, please check the [User Manual](./USER_MANUAL.md) or open an issue.