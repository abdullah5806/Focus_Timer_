const siteForm = document.getElementById('siteForm');
const siteInput = document.getElementById('siteInput');
const siteList = document.getElementById('siteList');
const messageEl = document.getElementById('message');
const wsStatusEl = document.getElementById('wsStatus');
const blockStatusEl = document.getElementById('blockStatus');
const toggleShieldBtn = document.getElementById('toggleShieldBtn');
const syncServerBtn = document.getElementById('syncServerBtn');

let renderedSites = '';
let currentSites = [];
let currentBlockingActive = false;

function sendMessage(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
      } else if (!response?.success) {
        reject(new Error(response?.error || 'The extension could not complete this request.'));
      } else {
        resolve(response);
      }
    });
  });
}

function showMessage(text, isError = true) {
  messageEl.textContent = text;
  messageEl.style.color = isError ? '#fca5a5' : '#ff875b';
}

function normalizeSite(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('Enter a website domain, such as youtube.com.');
  }

  const input = value.trim();
  const hasProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(input);
  let url;

  try {
    url = new URL(hasProtocol ? input : `https://${input}`);
  } catch {
    throw new Error('Enter a valid website domain, such as youtube.com.');
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS websites can be blocked.');
  }

  const hostname = url.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  const labels = hostname.split('.');
  const validHostname = hostname.length <= 253
    && labels.every((label) => (
      label.length > 0
      && label.length <= 63
      && /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(label)
    ));

  if (!validHostname) {
    throw new Error('Enter a valid website domain, such as youtube.com.');
  }

  return hostname;
}

function notificationPattern(site) {
  const isIpAddress = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(site);
  const hostPattern = isIpAddress || site === 'localhost' ? site : `*.${site}`;
  return `*://${hostPattern}/*`;
}

function requestNotificationPermission(site) {
  return new Promise((resolve, reject) => {
    chrome.permissions.request({
      permissions: ['contentSettings'],
      origins: [notificationPattern(site)]
    }, (granted) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(granted);
    });
  });
}

function renderSites(sites, notificationAccess) {
  const signature = JSON.stringify([sites, notificationAccess]);
  if (signature === renderedSites) return;
  renderedSites = signature;
  currentSites = sites;
  siteList.replaceChildren();

  if (sites.length === 0) {
    const empty = document.createElement('li');
    empty.textContent = 'No blocked sites configured.';
    empty.style.color = '#64748b';
    empty.style.justifyContent = 'center';
    siteList.appendChild(empty);
    return;
  }

  for (const site of sites) {
    const item = document.createElement('li');
    const label = document.createElement('span');
    const actions = document.createElement('div');
    const notificationButton = document.createElement('button');
    const removeButton = document.createElement('button');

    label.textContent = site;
    label.className = 'site-name';
    actions.className = 'site-actions';
    notificationButton.type = 'button';
    notificationButton.className = 'notify-site';
    removeButton.type = 'button';
    removeButton.className = 'remove-site';
    removeButton.textContent = '✕';
    removeButton.setAttribute('aria-label', `Remove ${site}`);

    const hasAccess = Boolean(notificationAccess?.[site]);
    if (hasAccess) {
      notificationButton.textContent = 'Notifications Blocked';
      notificationButton.disabled = true;
    } else {
      notificationButton.textContent = 'Block Alerts';
      notificationButton.addEventListener('click', async () => {
        showMessage('');
        try {
          const granted = await requestNotificationPermission(site);
          if (granted) {
            const refreshed = await sendMessage({ type: 'REFRESH' });
            renderStatus(refreshed);
          } else {
            showMessage(`Notification access was not granted for ${site}.`);
          }
        } catch (error) {
          showMessage(error.message);
        }
      });
    }

    removeButton.addEventListener('click', async () => {
      showMessage('');
      try {
        const response = await sendMessage({ type: 'REMOVE_BLOCKED_SITE', site });
        renderSites(response.blockedSites, notificationAccess);
        if (response.warning) showMessage(response.warning);
      } catch (error) {
        showMessage(error.message);
      }
    });

    actions.append(notificationButton, removeButton);
    item.append(label, actions);
    siteList.appendChild(item);
  }
}

function renderStatus(state) {
  currentBlockingActive = Boolean(state.blockingActive);

  if (state.wsConnected) {
    wsStatusEl.textContent = 'Connected (ws://8080)';
    wsStatusEl.className = 'connected';
  } else {
    wsStatusEl.textContent = 'Offline (ws://8080)';
    wsStatusEl.className = 'disconnected';
  }

  if (state.blockingActive) {
    blockStatusEl.textContent = 'ENFORCING';
    blockStatusEl.className = 'badge active';
    toggleShieldBtn.textContent = 'Disengage Focus Blocker';
    toggleShieldBtn.style.borderColor = 'rgba(239, 68, 68, 0.4)';
  } else {
    blockStatusEl.textContent = 'STANDBY';
    blockStatusEl.className = 'badge inactive';
    toggleShieldBtn.textContent = 'Engage Focus Blocker';
    toggleShieldBtn.style.borderColor = 'rgba(197, 138, 217, 0.5)';
  }

  renderSites(state.blockedSites || [], state.notificationAccess || {});
}

async function loadState() {
  try {
    const state = await sendMessage({ type: 'GET_STATE' });
    renderStatus(state);
  } catch (error) {
    showMessage(error.message);
  }
}

toggleShieldBtn.addEventListener('click', async () => {
  showMessage('');
  try {
    const nextState = !currentBlockingActive;
    const response = await sendMessage({ type: 'TOGGLE_BLOCKING', enable: nextState });
    renderStatus(response);
    showMessage(`Blocker is now ${nextState ? 'ACTIVE' : 'STANDBY'}.`, false);
  } catch (error) {
    showMessage(error.message);
  }
});

syncServerBtn.addEventListener('click', async () => {
  showMessage('Syncing with FocusTimer desktop server...', false);
  try {
    const res = await fetch('http://localhost:5001/api/blocklist');
    if (!res.ok) throw new Error('Could not reach FocusTimer server.');
    const data = await res.json();
    const sites = data.filter((d) => d.isActive).map((d) => d.domainUrl);
    
    // Add each site to extension if not present
    for (const site of sites) {
      if (!currentSites.includes(site)) {
        await sendMessage({ type: 'ADD_BLOCKED_SITE', site });
      }
    }
    const refreshed = await sendMessage({ type: 'REFRESH' });
    renderStatus(refreshed);
    showMessage(`Synced ${sites.length} sites from desktop database.`, false);
  } catch (err) {
    showMessage(err.message);
  }
});

siteForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showMessage('');

  try {
    const site = normalizeSite(siteInput.value);
    const response = await sendMessage({ type: 'ADD_BLOCKED_SITE', site });
    siteInput.value = '';
    renderSites(response.blockedSites, {});
    showMessage(`Added ${site} to distraction blocklist.`, false);
  } catch (error) {
    showMessage(error.message);
  }
});

loadState();
