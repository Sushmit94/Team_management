require('dotenv').config();

const cors = require('cors');
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const Team = require('./models/Team');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/team_management_module';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function generateInviteCode() {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  return `${randomPart}${timePart}`;
}

async function createUniqueInviteCode() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const inviteCode = generateInviteCode();
    const existingTeam = await Team.exists({ inviteCode });

    if (!existingTeam) {
      return inviteCode;
    }
  }

  throw new Error('Could not generate a unique invite code. Try again.');
}

function sendValidationError(res, message) {
  return res.status(400).json({ message });
}

app.post('/api/teams', async (req, res) => {
  try {
    const { teamName, event, description, maxMembers } = req.body;
    const parsedMaxMembers = Number(maxMembers);

    if (!teamName || !event || !description || !parsedMaxMembers) {
      return sendValidationError(
        res,
        'Team name, event, description, and maximum members are required.'
      );
    }

    if (!Number.isInteger(parsedMaxMembers) || parsedMaxMembers < 1) {
      return sendValidationError(res, 'Maximum members must be a positive integer.');
    }

    const inviteCode = await createUniqueInviteCode();
    const team = await Team.create({
      teamName,
      event,
      description,
      maxMembers: parsedMaxMembers,
      inviteCode
    });

    return res.status(201).json(team);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

app.get('/api/teams', async (req, res) => {
  try {
    const teams = await Team.find().sort({ createdAt: -1 });
    return res.json(teams);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

app.get('/api/teams/:id', async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ message: 'Team not found.' });
    }

    return res.json(team);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

app.post('/api/teams/:id/join', async (req, res) => {
  try {
    const { inviteCode, name, email } = req.body;
    const memberEmail = normalizeEmail(email);

    if (!inviteCode || !name || !memberEmail) {
      return sendValidationError(res, 'Invite code, member name, and email are required.');
    }

    const team = await Team.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ message: 'Team not found.' });
    }

    if (team.inviteCode !== String(inviteCode).trim().toUpperCase()) {
      return res.status(403).json({ message: 'Invalid invite code.' });
    }

    if (team.members.length >= team.maxMembers) {
      return res.status(409).json({ message: 'This team is already full.' });
    }

    const duplicateMember = team.members.some((member) => member.email === memberEmail);

    if (duplicateMember) {
      return res.status(409).json({ message: 'A member with this email already joined.' });
    }

    team.members.push({
      name,
      email: memberEmail
    });

    await team.save();
    return res.status(201).json(team);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

app.delete('/api/teams/:id/members/:memberId', async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);

    if (!team) {
      return res.status(404).json({ message: 'Team not found.' });
    }

    const member = team.members.id(req.params.memberId);

    if (!member) {
      return res.status(404).json({ message: 'Member not found.' });
    }

    member.deleteOne();
    await team.save();

    return res.json(team);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Team Management Module running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  });
