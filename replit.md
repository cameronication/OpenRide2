# replit.md

## Overview

This is a peer-to-peer ride sharing application built with a modern full-stack architecture. The system connects volunteer drivers with riders through secure access codes, providing a community-driven platform for safe and convenient transportation.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **Styling**: Tailwind CSS with shadcn/ui component library
- **State Management**: TanStack React Query for server state management
- **Build Tool**: Vite for development and production builds
- **UI Components**: Radix UI primitives with custom styling

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Authentication**: Replit Auth with OpenID Connect
- **Session Management**: Express sessions with PostgreSQL store

### Directory Structure
```
├── client/          # Frontend React application
├── server/          # Backend Express.js application
├── shared/          # Shared TypeScript types and schemas
└── migrations/      # Database migration files
```

## Key Components

### Authentication System
- **Provider**: Firebase Authentication with email/password
- **Session Storage**: Firebase token-based authentication
- **Security**: Bearer token authentication with Firebase Admin SDK verification
- **User Management**: Streamlined phone number setup after Firebase account creation (display name collected during signup)

### Payment System
- **Venmo Integration**: Complete Venmo payment workflow for seamless transactions
- **QR Code Upload**: Object storage system for driver QR code uploads with proper security
- **Payment Amounts**: Riders specify payment amounts during ride requests
- **Payment Display**: Comprehensive payment information shown throughout ride lifecycle
- **Mobile Integration**: Direct Venmo app links for quick payment processing

### Database Schema
- **Users**: Core user profiles with Firebase Authentication integration
- **Drivers**: Driver profiles with unique access codes and Venmo payment information
- **Driver Schedules**: Availability scheduling system
- **Ride Requests**: Ride booking and management system with payment amounts
- **Sessions**: Secure session storage for authentication

### Driver Management
- **Profile Creation**: Drivers can create profiles with unique 8-character codes
- **Accepting Rides Toggle**: Simple toggle to control accepting new ride requests
- **Schedule Management**: Time-based availability scheduling for weekly patterns
- **Request Handling**: Accept/decline ride requests
- **Simplified Status Model**: No online/offline tracking; only "Accepting Rides" toggle and schedule-based availability
- **Venmo Payment Setup**: Drivers can add Venmo usernames and upload QR codes for easy payment collection

### Ride Request System
- **Code-Based Booking**: Riders use driver codes to request rides
- **Status Tracking**: Pending, accepted, in-progress, completed, declined, cancelled
- **Schedule Validation**: Real-time availability checking with visual feedback
- **Smart Submit Button**: Disabled when driver unavailable with descriptive text
- **Bidirectional Communication**: Drivers see incoming requests, riders track their requests
- **History Tracking**: Complete ride history for both parties
- **Address Validation**: Integrated geocoding ensures all addresses are validated location names, not emails or IDs
- **User Display Names**: All rider and driver labels show given names (displayName) when available, falling back to email only when needed
- **Simplified Availability**: Changed from "Available/Unavailable" to "Accepting Rides/Not Accepting Rides" model
- **Schedule-Only Unavailability**: Removed online/offline status; unavailability determined purely by weekly schedule
- **Persistent Role State**: Rider/Driver toggle state preserved across page refreshes using localStorage
- **Venmo Payment Integration**: Complete payment workflow with QR code uploads, payment amount specification, and seamless Venmo app integration

## Data Flow

### Authentication Flow
1. User clicks "Sign In" → redirected to Replit Auth
2. Successful auth → user profile created/updated in database
3. Session established with PostgreSQL storage
4. Protected routes accessible with session validation

### Driver Registration Flow
1. Authenticated user creates driver profile
2. System generates unique 8-character driver code
3. Driver can toggle availability and set schedules
4. Driver profile becomes discoverable via code

### Ride Request Flow
1. Rider selects saved driver and enters ride details
2. System checks driver availability in real-time
3. Submit button disabled if driver unavailable with reason shown
4. Valid requests stored in database with "pending" status
5. Driver sees request in their dashboard
6. Driver accepts/declines request
7. Status updates propagated to both parties
8. Ride lifecycle tracked through completion

## External Dependencies

### Database
- **Neon Database**: Serverless PostgreSQL hosting
- **Connection**: WebSocket-based connection pooling
- **Migration**: Drizzle Kit for schema management

### Authentication
- **Replit Auth**: OAuth 2.0/OpenID Connect provider
- **Session Store**: PostgreSQL-backed session persistence
- **Security**: Secure cookies with domain restrictions

### Geocoding
- **OpenRouteService**: Address validation and geocoding API
- **Real-time Validation**: Live address suggestions and coordinate capture
- **Data Quality**: Ensures all addresses are proper location names, not user input errors

### UI Framework
- **shadcn/ui**: Pre-built accessible components
- **Radix UI**: Headless UI primitives
- **Tailwind CSS**: Utility-first styling
- **Lucide Icons**: Consistent iconography

### Development Tools
- **Vite**: Fast development server and build tool
- **TypeScript**: Type safety across frontend and backend
- **ESLint/Prettier**: Code quality and formatting
- **Replit Integration**: Development environment optimization

### Documentation
- **User Manual**: Comprehensive USER_MANUAL.md covering all platform features including streamlined phone number setup
- **Technical Documentation**: Complete architecture and implementation details in replit.md
- **API Documentation**: Inline code documentation and schemas

## Deployment Strategy

### Production Build
- **Frontend**: Vite builds to `dist/public` directory
- **Backend**: esbuild bundles server to `dist/index.js`
- **Assets**: Static files served by Express in production

### Environment Configuration
- **Database**: `DATABASE_URL` for Neon connection
- **Auth**: `REPL_ID`, `ISSUER_URL`, `SESSION_SECRET` for Replit Auth
- **Security**: `REPLIT_DOMAINS` for CORS configuration

### Development vs Production
- **Development**: Vite dev server with HMR and runtime error overlay
- **Production**: Express serves static files and API routes
- **Session Security**: Secure cookies enforced in production
- **Error Handling**: Comprehensive error boundaries and logging

### Scalability Considerations
- **Database**: Serverless PostgreSQL scales automatically
- **Sessions**: Database-backed sessions support horizontal scaling
- **Static Assets**: Can be moved to CDN for performance
- **API**: Stateless design enables load balancing