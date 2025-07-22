# L5X Code Dupe - Cloud Edition

## Overview

This is a React + Express.js application for processing and managing Rockwell Automation L5X files. The system provides an intelligent interface for uploading L5X files, extracting device information, and managing industrial automation configurations with AI-powered assistance.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

The application follows a modern full-stack architecture with clear separation between frontend and backend concerns:

**Frontend**: React with TypeScript, using Vite as the build tool and TanStack Query for state management
**Backend**: Express.js with TypeScript serving both API endpoints and static files
**Database**: PostgreSQL with Drizzle ORM for type-safe database operations
**UI Framework**: shadcn/ui components built on Radix UI primitives with Tailwind CSS
**AI Integration**: Anthropic Claude for intelligent chat assistance

## Key Components

### Frontend Architecture
- **Component Structure**: Modular React components organized by feature (file-upload, device-table, ai-chat, processing-section)
- **State Management**: TanStack Query for server state management with automatic caching and background updates
- **UI System**: shadcn/ui design system providing consistent, accessible components
- **Styling**: Tailwind CSS with CSS variables for theming support
- **Routing**: Wouter for lightweight client-side routing

### Backend Architecture
- **API Layer**: RESTful Express.js server with TypeScript
- **File Processing**: Multer for file upload handling with L5X validation
- **Storage Abstraction**: Interface-based storage system (currently in-memory, designed for easy database migration)
- **Service Layer**: Separated business logic for L5X parsing and AI interactions

### Database Schema
Using Drizzle ORM with PostgreSQL-compatible schema:
- **l5x_files**: Store uploaded L5X files with validation results
- **devices**: Store extracted device configurations and I/O mappings
- **chat_messages**: Store AI chat conversation history
- **processing_jobs**: Track background processing tasks and export operations

## Data Flow

1. **File Upload**: Users upload L5X files through drag-and-drop interface
2. **Validation**: Server validates L5X file structure and extracts device information
3. **Device Management**: Users can view, edit, and manage extracted device configurations
4. **AI Assistance**: Chat interface provides expert guidance on L5X files and automation best practices
5. **Processing**: Background jobs handle file processing and export operations

## External Dependencies

### Core Dependencies
- **@anthropic-ai/sdk**: AI chat functionality using Claude Sonnet 4
- **@neondatabase/serverless**: Database connection (Neon PostgreSQL)
- **drizzle-orm**: Type-safe database operations
- **@tanstack/react-query**: Server state management
- **xml2js**: L5X file parsing and XML manipulation

### UI Dependencies
- **@radix-ui/***: Accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **react-hook-form**: Form state management with validation
- **date-fns**: Date manipulation utilities

### Development Tools
- **vite**: Fast build tool and dev server
- **tsx**: TypeScript execution for server
- **esbuild**: Fast bundling for production builds

## Deployment Strategy

### Development
- Vite dev server for frontend with HMR
- tsx for server development with auto-restart
- Concurrent frontend and backend development

### Production Build
- Frontend: Vite builds optimized static assets
- Backend: esbuild bundles server code with external packages
- Static file serving through Express in production

### Environment Requirements
- **DATABASE_URL**: PostgreSQL connection string
- **ANTHROPIC_API_KEY**: Required for AI chat functionality
- **NODE_ENV**: Controls build optimizations and development features

### Database Setup
- Drizzle Kit for schema migrations
- `db:push` command for development schema updates
- PostgreSQL dialect with serverless-compatible drivers

The application is designed for easy deployment on platforms like Replit, with development-friendly defaults and production-ready build processes.