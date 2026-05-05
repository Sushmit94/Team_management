const API_BASE = '/api/teams';

const createTeamForm = document.querySelector('#createTeamForm');
const joinTeamForm = document.querySelector('#joinTeamForm');
const refreshTeamsButton = document.querySelector('#refreshTeamsButton');
const teamsList = document.querySelector('#teamsList');
const membersList = document.querySelector('#membersList');
const emptyState = document.querySelector('#emptyState');
const teamDashboard = document.querySelector('#teamDashboard');
const toast = document.querySelector('#toast');

const teamDetailsTitle = document.querySelector('#teamDetailsTitle');
const teamEvent = document.querySelector('#teamEvent');
const teamCapacity = document.querySelector('#teamCapacity');
const teamDescription = document.querySelector('#teamDescription');
const inviteCodeDisplay = document.querySelector('#inviteCodeDisplay');

let teams = [];
let selectedTeamId = null;
let toastTimer = null;

function showToast(message, type = 'success') {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.className = `toast show ${type}`;

  toastTimer = window.setTimeout(() => {
    toast.className = 'toast';
  }, 3200);
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong.');
  }

  return data;
}

function getFormData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function renderTeams() {
  if (!teams.length) {
    teamsList.innerHTML = '<p class="empty-copy">No teams created yet.</p>';
    return;
  }

  teamsList.innerHTML = teams
    .map((team) => {
      const isActive = team._id === selectedTeamId ? 'active' : '';
      const capacity = `${team.members.length}/${team.maxMembers}`;

      return `
        <article class="team-card ${isActive}" data-team-id="${team._id}" tabindex="0">
          <h3>${escapeHtml(team.teamName)}</h3>
          <p>${escapeHtml(team.event)}</p>
          <div class="team-card-meta">
            <span>${capacity} members</span>
            <span>Code ${escapeHtml(team.inviteCode)}</span>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderSelectedTeam(team) {
  if (!team) {
    emptyState.classList.remove('hidden');
    teamDashboard.classList.add('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  teamDashboard.classList.remove('hidden');

  teamDetailsTitle.textContent = team.teamName;
  teamEvent.textContent = team.event;
  teamCapacity.textContent = `${team.members.length} / ${team.maxMembers}`;
  teamDescription.textContent = team.description;
  inviteCodeDisplay.textContent = `Invite: ${team.inviteCode}`;
  document.querySelector('#inviteCode').value = team.inviteCode;

  if (!team.members.length) {
    membersList.innerHTML = '<p class="empty-copy">No members have joined this team yet.</p>';
    return;
  }

  membersList.innerHTML = team.members
    .map(
      (member) => `
        <article class="member-row">
          <div>
            <h4>${escapeHtml(member.name)}</h4>
            <p>${escapeHtml(member.email)}</p>
          </div>
          <button class="remove-button" type="button" data-member-id="${member._id}">
            Remove / Leave
          </button>
        </article>
      `
    )
    .join('');
}

async function loadTeams({ keepSelection = true } = {}) {
  teams = await requestJson(API_BASE);

  if (!keepSelection || !teams.some((team) => team._id === selectedTeamId)) {
    selectedTeamId = teams[0]?._id || null;
  }

  renderTeams();
  renderSelectedTeam(teams.find((team) => team._id === selectedTeamId));
}

createTeamForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  try {
    const payload = getFormData(createTeamForm);
    const team = await requestJson(API_BASE, {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    createTeamForm.reset();
    document.querySelector('#maxMembers').value = 4;
    selectedTeamId = team._id;
    await loadTeams();
    showToast(`Created ${team.teamName}. Invite code: ${team.inviteCode}`);
  } catch (error) {
    showToast(error.message, 'error');
  }
});

joinTeamForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!selectedTeamId) {
    showToast('Select a team first.', 'error');
    return;
  }

  try {
    const payload = {
      name: document.querySelector('#memberName').value,
      email: document.querySelector('#memberEmail').value,
      inviteCode: document.querySelector('#inviteCode').value
    };

    const team = await requestJson(`${API_BASE}/${selectedTeamId}/join`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    teams = teams.map((item) => (item._id === team._id ? team : item));
    joinTeamForm.reset();
    renderTeams();
    renderSelectedTeam(team);
    showToast(`${payload.name} joined ${team.teamName}.`);
  } catch (error) {
    showToast(error.message, 'error');
  }
});

teamsList.addEventListener('click', (event) => {
  const teamCard = event.target.closest('[data-team-id]');

  if (!teamCard) {
    return;
  }

  selectedTeamId = teamCard.dataset.teamId;
  renderTeams();
  renderSelectedTeam(teams.find((team) => team._id === selectedTeamId));
});

teamsList.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') {
    return;
  }

  const teamCard = event.target.closest('[data-team-id]');

  if (teamCard) {
    event.preventDefault();
    teamCard.click();
  }
});

membersList.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-member-id]');

  if (!button || !selectedTeamId) {
    return;
  }

  try {
    const team = await requestJson(`${API_BASE}/${selectedTeamId}/members/${button.dataset.memberId}`, {
      method: 'DELETE'
    });

    teams = teams.map((item) => (item._id === team._id ? team : item));
    renderTeams();
    renderSelectedTeam(team);
    showToast('Member removed from team.');
  } catch (error) {
    showToast(error.message, 'error');
  }
});

refreshTeamsButton.addEventListener('click', async () => {
  try {
    await loadTeams();
    showToast('Teams refreshed.');
  } catch (error) {
    showToast(error.message, 'error');
  }
});

loadTeams({ keepSelection: false }).catch((error) => {
  showToast(error.message, 'error');
});
