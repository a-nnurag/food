# SmartMeal AI

A lightweight full-stack web app with an animated landing page, chatbot interface, and a 7-day meal planning system.

## Features
- Animated landing page with modern fitness-app inspired UI
- 7-Day meal plan generation based on personal stats
- Chatbot-style interface
- Checkbox tracking with persistent state (via `localStorage`)

## Getting Started

### Backend
1. Navigate to the `backend` directory.
2. Run `npm install` to install dependencies.
3. Edit the `.env` file and replace the `GROQ_API_KEY` placeholder with your actual Groq API key.
4. Run `npm start` to start the backend server on port 8080.

### Frontend
1. Open the `frontend/index.html` file in your browser, or serve it using a static server.

## Deployment (GCP)
- **Backend:** Ready for Google Cloud Run (Dockerfile included).
- **Frontend:** Ready for static hosting (e.g., Google Cloud Storage or Firebase Hosting).
