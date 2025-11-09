# Habit Tracker App

A modern habit tracking application built with React, Express, and TypeScript. Features AI-powered coaching and the ROMA planning methodology to help users build and maintain daily habits.

## Features

- **Smart Habit Tracking**: Create, track, and manage daily habits with streak counting
- **AI Coach**: Get personalized advice and motivation for your habits
- **ROMA Planning**: Automatic micro-step generation for different habit types
- **Progress Visualization**: Visual progress rings and streak displays
- **Real-time Updates**: Live habit completion tracking
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- **Frontend**: React 18 + TypeScript, Tailwind CSS, Radix UI components
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **State Management**: TanStack Query for server state
- **Build Tool**: Vite
- **AI Integration**: Fireworks AI for habit coaching

## Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL database
- Fireworks AI API key (for coaching features)

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd habit-tracker-app
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
# Create .env file with:
DATABASE_URL=your_postgresql_connection_string
SENTIENT_API_KEY=your_fireworks_ai_api_key
SENTIENT_API_URL=https://api.fireworks.ai/inference/v1/chat/completions
```

4. Set up the database:
```bash
npm run db:push
```

5. Start the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:5000`

## Project Structure

```
├── client/          # React frontend
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── pages/       # Application pages
│   │   ├── lib/         # Utilities and API client
│   │   └── hooks/       # Custom React hooks
├── server/          # Express backend
│   ├── routes.ts    # API routes
│   ├── storage.ts   # Database operations
│   └── index.ts     # Server entry point
├── shared/          # Shared types and schemas
└── package.json
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run check` - Type check
- `npm run db:push` - Push database schema changes

## License

MIT