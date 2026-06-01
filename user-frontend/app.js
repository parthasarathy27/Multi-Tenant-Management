const API_PUBLIC = 'http://localhost:5000/api/public';

// DOM elements
const evaluationForm = document.getElementById('evaluation-form');
const orgSelect = document.getElementById('org-select');
const featureKeyInput = document.getElementById('feature-key');

const resultWidget = document.getElementById('result-widget');
const resultIconSuccess = document.getElementById('result-icon-success');
const resultIconFailure = document.getElementById('result-icon-failure');
const resultIconWarning = document.getElementById('result-icon-warning');
const resultStatusTitle = document.getElementById('result-status-title');
const resultStatusDesc = document.getElementById('result-status-desc');
const resultMessage = document.getElementById('result-message');

const toastContainer = document.getElementById('toast-container');

// State
let organizations = [];

// Initialize
async function init() {
  await fetchOrganizations();
  resolveUrlParams();
}

// Show Toast
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-message">${message}</span>`;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}

// Fetch organizations for the dropdown
async function fetchOrganizations() {
  try {
    const response = await fetch(`${API_PUBLIC}/organizations`);
    if (!response.ok) throw new Error('Failed to load organizations');
    
    organizations = await response.json();
    
    orgSelect.innerHTML = '<option value="" disabled selected>Select your organization...</option>';
    
    if (organizations.length === 0) {
      orgSelect.innerHTML = '<option value="" disabled>No organizations active</option>';
      return;
    }
    
    organizations.forEach(org => {
      const option = document.createElement('option');
      option.value = org.id;
      option.textContent = org.name;
      orgSelect.appendChild(option);
    });
  } catch (error) {
    console.error('Error fetching organizations:', error);
    orgSelect.innerHTML = '<option value="" disabled>Failed to load organizations</option>';
    showToast('Failed to load active tenants.', 'error');
  }
}

// Auto-resolve organization from URL query parameters (e.g. ?org=acme or ?orgId=uuid)
function resolveUrlParams() {
  const urlParams = new URLSearchParams(window.location.search);
  const orgParam = urlParams.get('org') || urlParams.get('orgSlug');
  const orgIdParam = urlParams.get('orgId');
  const keyParam = urlParams.get('key') || urlParams.get('flag');

  if (orgIdParam) {
    orgSelect.value = orgIdParam;
  } else if (orgParam) {
    const matchedOrg = organizations.find(o => o.slug.toLowerCase() === orgParam.toLowerCase());
    if (matchedOrg) {
      orgSelect.value = matchedOrg.id;
    }
  }

  if (keyParam) {
    featureKeyInput.value = keyParam;
  }
}

// Form Submit - Check flag status
evaluationForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const organizationId = orgSelect.value;
  const featureKey = featureKeyInput.value.trim();
  
  const selectedOrg = organizations.find(o => o.id === organizationId);
  const orgName = selectedOrg ? selectedOrg.name : 'your organization';

  if (!organizationId || !featureKey) {
    showToast('Please select an organization and enter a feature key', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_PUBLIC}/check-flag`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ organizationId, featureKey })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to evaluate feature flag');
    }

    displayResult(data, orgName);
  } catch (error) {
    showToast(error.message, 'error');
    resultWidget.classList.add('hidden');
  }
});

// Display status widget results dynamically
function displayResult(result, orgName) {
  // Hide all status icons first
  resultIconSuccess.classList.add('hidden');
  resultIconFailure.classList.add('hidden');
  resultIconWarning.classList.add('hidden');
  
  // Clear widget theme classes
  resultWidget.classList.remove('success', 'failure', 'warning', 'hidden');

  const escapedKey = escapeHtml(result.featureKey);
  const escapedOrg = escapeHtml(orgName);

  if (result.exists) {
    if (result.isEnabled) {
      // Enabled State
      resultWidget.classList.add('success');
      resultIconSuccess.classList.remove('hidden');
      resultStatusTitle.textContent = 'Status: Active';
      resultStatusTitle.style.color = 'var(--success-color)';
      resultStatusDesc.textContent = `Feature is enabled for ${escapedOrg}`;
      resultMessage.innerHTML = `The feature flag <strong>${escapedKey}</strong> is configured and <strong>ENABLED</strong> for your organization. You have access to this feature.`;
    } else {
      // Disabled State
      resultWidget.classList.add('failure');
      resultIconFailure.classList.remove('hidden');
      resultStatusTitle.textContent = 'Status: Inactive';
      resultStatusTitle.style.color = 'var(--danger-color)';
      resultStatusDesc.textContent = `Feature is disabled for ${escapedOrg}`;
      resultMessage.innerHTML = `The feature flag <strong>${escapedKey}</strong> is configured but currently <strong>DISABLED</strong> for your organization. Access is restricted.`;
    }
  } else {
    // Not Found State
    resultWidget.classList.add('warning');
    resultIconWarning.classList.remove('hidden');
    resultStatusTitle.textContent = 'Status: Not Found';
    resultStatusTitle.style.color = 'var(--warning-color)';
    resultStatusDesc.textContent = `Flag is undefined for ${escapedOrg}`;
    resultMessage.innerHTML = `The feature flag <strong>${escapedKey}</strong> is not configured for your organization. Unregistered flags default to <strong>DISABLED</strong>.`;
  }
}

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
