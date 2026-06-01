const API_BASE = 'http://localhost:5000/api/super-admin';

// DOM elements
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const createOrgForm = document.getElementById('create-org-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const orgNameInput = document.getElementById('org-name');
const orgsList = document.getElementById('orgs-list');
const orgCount = document.getElementById('org-count');
const btnLogout = document.getElementById('btn-logout');
const toastContainer = document.getElementById('toast-container');
const adminDisplayName = document.getElementById('admin-display-name');

// App state
let token = localStorage.getItem('super_admin_token') || null;

// Initialize app
function init() {
  if (token) {
    showDashboard();
  } else {
    showLogin();
  }
}

// Show Toast Notification
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-message">${message}</span>
  `;
  toastContainer.appendChild(toast);

  // Remove toast after 3 seconds
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}

// Show/Hide Screens
function showLogin() {
  loginScreen.classList.remove('hidden');
  dashboardScreen.classList.add('hidden');
  usernameInput.value = '';
  passwordInput.value = '';
}

function showDashboard() {
  loginScreen.classList.add('hidden');
  dashboardScreen.classList.remove('hidden');
  adminDisplayName.textContent = 'superadmin';
  fetchOrganizations();
}

// API Calls
async function fetchOrganizations() {
  try {
    const response = await fetch(`${API_BASE}/organizations`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (response.status === 401 || response.status === 403) {
      // Token expired or invalid, force logout
      handleSignOut();
      showToast('Session expired. Please log in again.', 'error');
      return;
    }

    if (!response.ok) {
      throw new Error('Failed to fetch organizations');
    }

    const orgs = await response.json();
    renderOrganizations(orgs);
  } catch (error) {
    console.error('Error fetching organizations:', error);
    showToast('Failed to load organizations. Please try again.', 'error');
  }
}

function renderOrganizations(orgs) {
  orgsList.innerHTML = '';
  orgCount.textContent = `${orgs.length} Tenant${orgs.length === 1 ? '' : 's'}`;

  if (orgs.length === 0) {
    orgsList.innerHTML = `
      <tr>
        <td colspan="4" class="text-center text-muted">No organizations registered yet.</td>
      </tr>
    `;
    return;
  }

  orgs.forEach(org => {
    const row = document.createElement('tr');
    const dateStr = new Date(org.createdAt).toLocaleString();
    row.innerHTML = `
      <td data-label="Name" style="font-weight: 600;">${escapeHtml(org.name)}</td>
      <td data-label="Slug"><span class="tenant-slug">${escapeHtml(org.slug)}</span></td>
      <td data-label="ID"><span class="tenant-id">${escapeHtml(org.id)}</span></td>
      <td data-label="Created At" class="text-muted">${dateStr}</td>
    `;
    orgsList.appendChild(row);
  });
}

// Login Submit
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  try {
    const response = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Authentication failed');
    }

    token = data.token;
    localStorage.setItem('super_admin_token', token);
    showToast('Authentication successful!');
    showDashboard();
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// Create Organization Submit
createOrgForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = orgNameInput.value.trim();

  try {
    const response = await fetch(`${API_BASE}/organizations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ name })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to create organization');
    }

    showToast(`Organization "${data.name}" provisioned successfully!`);
    orgNameInput.value = '';
    fetchOrganizations();
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// Logout
function handleSignOut() {
  token = null;
  localStorage.removeItem('super_admin_token');
  showLogin();
}

btnLogout.addEventListener('click', () => {
  handleSignOut();
  showToast('Logged out successfully');
});

// Utility: HTML Escaping to prevent XSS
function escapeHtml(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Start
init();
