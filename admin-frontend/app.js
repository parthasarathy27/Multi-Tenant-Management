const API_PUBLIC = 'http://localhost:5000/api/public';
const API_ORG_ADMIN = 'http://localhost:5000/api/org-admin';

// DOM elements
const authScreen = document.getElementById('auth-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const tabLogin = document.getElementById('tab-login');
const tabSignup = document.getElementById('tab-signup');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');

const loginUsernameInput = document.getElementById('login-username');
const loginPasswordInput = document.getElementById('login-password');

const signupOrgSelect = document.getElementById('signup-org');
const signupUsernameInput = document.getElementById('signup-username');
const signupPasswordInput = document.getElementById('signup-password');

const createFlagForm = document.getElementById('create-flag-form');
const flagKeyInput = document.getElementById('flag-key');
const flagDescInput = document.getElementById('flag-desc');
const flagEnabledInput = document.getElementById('flag-enabled');

const flagsList = document.getElementById('flags-list');
const flagsCount = document.getElementById('flags-count');

const orgDisplayName = document.getElementById('org-display-name');
const adminDisplayName = document.getElementById('admin-display-name');
const btnLogout = document.getElementById('btn-logout');
const toastContainer = document.getElementById('toast-container');

// App state
let token = localStorage.getItem('org_admin_token') || null;
let currentUser = null;

try {
  const cachedUser = localStorage.getItem('org_admin_user');
  if (cachedUser) currentUser = JSON.parse(cachedUser);
} catch (e) {
  console.error('Failed to parse cached user', e);
}

// Initialize App
function init() {
  // Always load organizations for the signup form list
  fetchOrganizationsList();

  if (token && currentUser) {
    showDashboard();
  } else {
    showAuth();
  }
}

// Show/Hide Screens
function showAuth() {
  authScreen.classList.remove('hidden');
  dashboardScreen.classList.add('hidden');
  resetForms();
}

function showDashboard() {
  authScreen.classList.add('hidden');
  dashboardScreen.classList.remove('hidden');
  
  orgDisplayName.textContent = currentUser.organizationName || 'My Organization';
  adminDisplayName.textContent = currentUser.username || 'Admin';
  
  fetchFeatureFlags();
}

function resetForms() {
  loginUsernameInput.value = '';
  loginPasswordInput.value = '';
  signupUsernameInput.value = '';
  signupPasswordInput.value = '';
  signupOrgSelect.value = '';
}

// Tab Switching
tabLogin.addEventListener('click', () => {
  tabLogin.classList.add('active');
  tabSignup.classList.remove('active');
  loginForm.classList.remove('hidden');
  signupForm.classList.add('hidden');
});

tabSignup.addEventListener('click', () => {
  tabSignup.classList.add('active');
  tabLogin.classList.remove('active');
  signupForm.classList.remove('hidden');
  loginForm.classList.add('hidden');
});

// Show Toast Notification
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-message">${message}</span>`;
  toastContainer.appendChild(toast);

  // Remove toast after 3 seconds
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}

// API Calls
async function fetchOrganizationsList() {
  try {
    const response = await fetch(`${API_PUBLIC}/organizations`);
    if (!response.ok) throw new Error('Failed to load organizations');
    
    const orgs = await response.json();
    
    signupOrgSelect.innerHTML = '<option value="" disabled selected>Select your organization...</option>';
    
    if (orgs.length === 0) {
      signupOrgSelect.innerHTML = '<option value="" disabled>No organizations found. Contact Super Admin.</option>';
      return;
    }
    
    orgs.forEach(org => {
      const option = document.createElement('option');
      option.value = org.id;
      option.textContent = org.name;
      signupOrgSelect.appendChild(option);
    });
  } catch (error) {
    console.error('Error fetching organizations list:', error);
    signupOrgSelect.innerHTML = '<option value="" disabled>Failed to load organizations</option>';
  }
}

async function fetchFeatureFlags() {
  try {
    const response = await fetch(`${API_ORG_ADMIN}/flags`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (response.status === 401 || response.status === 403) {
      handleSignOut();
      showToast('Session expired. Please sign in again.', 'error');
      return;
    }

    if (!response.ok) throw new Error('Failed to load feature flags');

    const flags = await response.json();
    renderFeatureFlags(flags);
  } catch (error) {
    console.error('Error fetching flags:', error);
    showToast('Failed to load feature flags. Please reload.', 'error');
  }
}

function renderFeatureFlags(flags) {
  flagsList.innerHTML = '';
  flagsCount.textContent = `${flags.length} Flag${flags.length === 1 ? '' : 's'}`;

  if (flags.length === 0) {
    flagsList.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-muted">No feature flags created yet.</td>
      </tr>
    `;
    return;
  }

  // Sort flags by key for cleaner rendering
  flags.sort((a, b) => a.featureKey.localeCompare(b.featureKey));

  flags.forEach(flag => {
    const row = document.createElement('tr');
    const updatedDate = new Date(flag.updatedAt).toLocaleString();
    
    row.innerHTML = `
      <td data-label="Feature Key"><span class="feature-key-display">${escapeHtml(flag.featureKey)}</span></td>
      <td data-label="Description" class="text-muted" style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
        ${escapeHtml(flag.description || 'No description provided')}
      </td>
      <td data-label="Status">
        <div class="list-toggle">
          <label class="toggle-switch">
            <input type="checkbox" class="flag-status-toggle" data-id="${flag.id}" ${flag.isEnabled ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
      </td>
      <td data-label="Modified" class="text-muted" style="font-size: 13px;">${updatedDate}</td>
      <td data-label="Actions" class="text-right">
        <button class="btn-danger-outline btn-delete-flag" data-id="${flag.id}" data-key="${flag.featureKey}">Delete</button>
      </td>
    `;

    const toggle = row.querySelector('.flag-status-toggle');
    toggle.addEventListener('change', async (e) => {
      const isEnabled = e.target.checked;
      const flagId = e.target.dataset.id;
      await updateFlagStatus(flagId, isEnabled);
    });

    // Hook delete button
    const deleteBtn = row.querySelector('.btn-delete-flag');
    deleteBtn.addEventListener('click', async (e) => {
      const flagId = e.target.dataset.id;
      const flagKey = e.target.dataset.key;
      if (confirm(`Are you sure you want to delete feature flag "${flagKey}"?`)) {
        await deleteFlag(flagId);
      }
    });

    flagsList.appendChild(row);
  });
}

// Update Feature Flag Status
async function updateFlagStatus(id, isEnabled) {
  try {
    const response = await fetch(`${API_ORG_ADMIN}/flags/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ isEnabled })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to update feature flag state');
    }

    showToast(`Flag "${data.featureKey}" updated successfully to ${isEnabled ? 'ENABLED' : 'DISABLED'}.`);
    // Soft update timestamp in display
    fetchFeatureFlags();
  } catch (error) {
    showToast(error.message, 'error');
    fetchFeatureFlags(); // Revert checkbox to correct database state
  }
}

// Delete Feature Flag
async function deleteFlag(id) {
  try {
    const response = await fetch(`${API_ORG_ADMIN}/flags/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to delete feature flag');
    }

    showToast(`Feature flag deleted successfully.`);
    fetchFeatureFlags();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// Login form submit
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = loginUsernameInput.value.trim();
  const password = loginPasswordInput.value;

  try {
    const response = await fetch(`${API_ORG_ADMIN}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to sign in');
    }

    token = data.token;
    currentUser = data.user;

    localStorage.setItem('org_admin_token', token);
    localStorage.setItem('org_admin_user', JSON.stringify(currentUser));

    showToast('Sign in successful!');
    showDashboard();
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// Signup form submit
signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const organizationId = signupOrgSelect.value;
  const username = signupUsernameInput.value.trim();
  const password = signupPasswordInput.value;

  try {
    const response = await fetch(`${API_ORG_ADMIN}/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username, password, organizationId })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Signup failed');
    }

    token = data.token;
    currentUser = data.user;

    localStorage.setItem('org_admin_token', token);
    localStorage.setItem('org_admin_user', JSON.stringify(currentUser));

    showToast('Signup successful! Welcome aboard.');
    showDashboard();
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// Create Feature Flag form submit
createFlagForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const featureKey = flagKeyInput.value.trim();
  const description = flagDescInput.value.trim();
  const isEnabled = flagEnabledInput.checked;

  try {
    const response = await fetch(`${API_ORG_ADMIN}/flags`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ featureKey, description, isEnabled })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to create feature flag');
    }

    showToast(`Feature flag "${data.featureKey}" created!`);
    flagKeyInput.value = '';
    flagDescInput.value = '';
    flagEnabledInput.checked = false;
    fetchFeatureFlags();
  } catch (error) {
    showToast(error.message, 'error');
  }
});

// Logout
function handleSignOut() {
  token = null;
  currentUser = null;
  localStorage.removeItem('org_admin_token');
  localStorage.removeItem('org_admin_user');
  showAuth();
}

btnLogout.addEventListener('click', () => {
  handleSignOut();
  showToast('Signed out successfully');
});

// Utility: HTML Escaping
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
