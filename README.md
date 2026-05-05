# Team Management Module

A local team management module for collaborative platforms such as hackathon or competition portals. It uses vanilla HTML/CSS/JavaScript on the frontend, Express.js on the backend, and MongoDB with Mongoose for persistence.

## Features

- Create teams with team name, event, description, and maximum member limit.
- Generate a unique invite code for every team.
- View all teams and open a team dashboard.
- Join a team by entering name, email, and invite code.
- Remove or leave members from the team member list.
- Responsive single-page UI using the browser `fetch()` API.

## API Endpoints

- `POST /api/teams` - Create a new team.
- `GET /api/teams` - Retrieve all teams.
- `GET /api/teams/:id` - Fetch details for one team.
- `POST /api/teams/:id/join` - Join a team using the invite code.
- `DELETE /api/teams/:id/members/:memberId` - Remove or leave a team.

## Setup

1. Install Node.js and MongoDB.
2. Start MongoDB locally.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a local environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

5. Run the server:

   ```bash
   npm start
   ```

6. Open the app:

   ```text
   http://localhost:3000
   ```

## Project Structure

```text
team-management-module/
  models/
    Team.js
  public/
    index.html
    style.css
    app.js
  .env.example
  package.json
  README.md
  server.js
```

## Example Create Team Payload

```json
{
  "teamName": "Byte Builders",
  "event": "HackFest 2026",
  "description": "A team building an event collaboration tool.",
  "maxMembers": 4
}
```
