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

**Requirement:** Docker Desktop.

Start the application:

```bash
docker compose up --build
```

Open: http://localhost:3000

Health check: http://localhost:3000/api/health

## Project Structure
- `backend/` – Express API and complaint storage
- `frontend/` – React application
- `Dockerfile` – Application container
- `docker-compose.yml` – Docker configuration

## Limitations
- This is a working prototype using local complaint storage.
- It does not currently connect to government complaint systems.
- Voice recognition depends on browser and device support.
- Real-time notifications and automated authority escalation are not currently implemented.

## Future Scope

### 1. Smart Complaint Escalation & Accountability

NammaVoice aims to go beyond complaint registration by introducing an automated escalation mechanism for unresolved civic complaints.

Planned capabilities:

- **Time-Based Escalation:** Flag complaints that remain unresolved beyond a configurable response threshold, initially proposed as 48 hours.
- **Escalation Hierarchy:** Route delayed complaints through relevant municipal officers and higher administrative authorities based on complaint category and jurisdiction.
- **Escalation History:** Maintain a transparent timeline of complaint registration, status changes and escalation events.
- **Citizen Notifications:** Inform citizens whenever their complaints are escalated.
- **Resolution Verification:** Ask citizens to confirm whether an issue has actually been resolved, with an option to reopen or flag incorrectly closed complaints.

### 2. Regional Language Improvements
Improve speech recognition and natural conversation support for Tamil and other regional Indian languages.

### 3. Official Civic Platform Integrations
Explore integrations with relevant municipal complaint systems and public-service platforms.

### 4. Ward-Level Complaint Analytics
Identify recurring civic issues and visualise complaint patterns across localities to support better civic planning.

### 5. Voice-Based Status Updates
Allow citizens to check complaint progress and receive updates through natural voice conversations.

**Note:** Smart Complaint Escalation and the other features listed under Future Scope are planned enhancements. The current prototype does not have live government authority integrations.
