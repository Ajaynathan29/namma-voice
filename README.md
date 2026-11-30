# NammaVoice – AI-Powered Civic Assistant

NammaVoice is a voice-first civic assistant that helps citizens report and track everyday civic issues through natural conversation.

## Problem
Citizens often face language barriers and complicated forms when reporting civic problems.

## Solution
NammaVoice allows citizens to:
- Report civic issues using voice.
- Identify complaint categories.
- Provide location and duration.
- Review and confirm complaints.
- Receive a unique complaint ID.
- Track complaints using that ID.

## Technology Stack
- React and Vite
- Node.js and Express
- Browser Web Speech API
- JSON-based local storage
- Docker and Docker Compose

## Run with Docker
Requirements: Docker Desktop.

Start the application:

    docker compose up --build

Open http://localhost:3000

Health check: http://localhost:3000/api/health

## Project Structure
- backend/ – Express API and complaint storage
- frontend/ – React application
- Dockerfile – Application container
- docker-compose.yml – Docker configuration

## Limitations
This is a working prototype using local complaint storage. It does not currently connect to government complaint systems. Voice recognition depends on browser and device support.

## Future Scope
- Improved regional-language recognition.
- Official civic platform integrations.
- Ward-level complaint analytics.
- Complaint notifications and status updates.
