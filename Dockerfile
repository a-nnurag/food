FROM node:18

WORKDIR /app

# Copy the backend package.json and install dependencies
COPY backend/package*.json ./backend/
RUN cd backend && npm install

# Copy both backend and frontend directories
COPY backend/ ./backend/
COPY frontend/ ./frontend/

# Expose port and start server
EXPOSE 8080
CMD ["node", "backend/server.js"]
