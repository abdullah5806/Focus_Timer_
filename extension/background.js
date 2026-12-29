const WS_URL = 'ws://localhost:8080';
const DEFAULT_BLOCKED_SITES = [
  'youtube.com',
  'instagram.com',
  'reddit.com',
  'twitter.com',
  'x.com',
  'facebook.com'
];
const RULE_ID_START = 1000;
const MAX_BLOCKED_SITES = 1000;
const MANAGED_RULE_ID_END = RULE_ID_START + MAX_BLOCKED_SITES;

let socket = null;
let reconnectTimeout = null;
let heartbeatInterval = null;

function storageGet(defaults) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(defaults, (result) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(result);
    });
  });
}

function storageSet(values) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(values, () => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve();
    });
  });
}

function getDynamicRules() {
  return new Promise((resolve, reject) => {
    chrome.declarativeNetRequest.getDynamicRules((rules) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(rules);
    });
  });
}

function updateDynamicRules(options) {
  return new Promise((resolve, reject) => {
    chrome.declarativeNetRequest.updateDynamicRules(options, () => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve();
    });
  });
}

function containsPermission(details) {
  return new Promise((resolve, reject) => {
    chrome.permissions.contains(details, (contains) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(contains);
    });
  });
}

function removePermission(details) {
  return new Promise((resolve, reject) => {
    chrome.permissions.remove(details, (removed) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(removed);
    });
  });
}

function notificationPattern(site) {
  const isIpAddress = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(site);
  const hostPattern = isIpAddress || site === 'localhost' ? site : `*.${site}`;
  return `*://${hostPattern}/*`;
}

function getNotificationSetting(primaryUrl) {
  return new Promise((resolve, reject) => {
    chrome.contentSettings.notifications.get({ primaryUrl }, (result) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(result.setting);
    });
  });
}

function setNotificationSetting(pattern, setting) {
  return new Promise((resolve, reject) => {
    chrome.contentSettings.notifications.set({
      primaryPattern: pattern,
      setting,
      scope: 'regular'
    }, () => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve();
    });
  });
}

async function applyNotificationSettings(blockedSites) {
  const hasContentSettingsPermission = await containsPermission({
    permissions: ['contentSettings']
  });
  if (!hasContentSettingsPermission) return;

  const stored = await storageGet({ previousNotificationSettings: {} });
  const savedSettings = stored.previousNotificationSettings;
  const previousSettings = savedSettings && typeof savedSettings === 'object'
    ? { ...savedSettings }
    : {};

  for (const site of blockedSites) {
    const pattern = notificationPattern(site);
    const hasSitePermission = await containsPermission({ origins: [pattern] });
    if (!hasSitePermission) continue;

    if (!Object.prototype.hasOwnProperty.call(previousSettings, site)) {
      previousSettings[site] = await getNotificationSetting(`https://${site}/`);
      await storageSet({ previousNotificationSettings: previousSettings });
    }

    await setNotificationSetting(pattern, 'block');
  }

  for (const site of Object.keys(previousSettings)) {
    if (blockedSites.includes(site)) continue;
    await setNotificationSetting(notificationPattern(site), previousSettings[site]);
    delete previousSettings[site];
  }

  await storageSet({ previousNotificationSettings: previousSettings });
}

async function getNotificationAccess(blockedSites) {
  const hasContentSettingsPermission = await containsPermission({
    permissions: ['contentSettings']
  });
  const notificationAccess = {};

  for (const site of blockedSites) {
    const hasSitePermission = hasContentSettingsPermission
      && await containsPermission({ origins: [notificationPattern(site)] });
    notificationAccess[site] = hasSitePermission
      && await getNotificationSetting(`https://${site}/`) === 'block';
  }

  return notificationAccess;
}

function normalizeSite(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('Enter a website domain, such as example.com.');
  }

  const input = value.trim();
  const hasProtocol = /^[a-z][a-z\d+.-]*:\/\//i.test(input);
  let url;

  try {
    url = new URL(hasProtocol ? input : `https://${input}`);
  } catch {
    throw new Error('Enter a valid website domain, such as example.com.');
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
    throw new Error('Enter a valid website domain, such as example.com.');
  }

  return hostname;
}

function normalizeStoredSites(value) {
  const sites = [];
  const candidates = Array.isArray(value) ? value : DEFAULT_BLOCKED_SITES;

  for (const candidate of candidates) {
    try {
      const site = normalizeSite(candidate);
      if (!sites.includes(site)) sites.push(site);
    } catch (error) {
      console.warn('[FocusTimer Blocker] Ignoring invalid saved site:', error.message);
    }

    if (sites.length === MAX_BLOCKED_SITES) break;
  }

  return sites;
}

async function getStoredState() {
  const stored = await storageGet({
    blockedSites: DEFAULT_BLOCKED_SITES,
    blockingActive: false,
    wsConnected: false
  });

  return {
    blockedSites: normalizeStoredSites(stored.blockedSites),
    blockingActive: Boolean(stored.blockingActive),
    wsConnected: Boolean(stored.wsConnected)
  };
}

async function applyRules(blockingActive, blockedSites) {
  const currentRules = await getDynamicRules();
  const removeRuleIds = currentRules
    .filter((rule) => rule.id >= RULE_ID_START && rule.id < MANAGED_RULE_ID_END)
    .map((rule) => rule.id);
  const addRules = blockingActive
    ? blockedSites.map((site, index) => ({
      id: RULE_ID_START + index,
      priority: 1,
      action: {
        type: 'redirect',
        redirect: { extensionPath: '/blocked.html' }
      },
      condition: {
        urlFilter: `||${site}^`,
        resourceTypes: ['main_frame']
      }
    }))
    : [];

  await updateDynamicRules({ removeRuleIds, addRules });
}

async function setBlocking(enabled) {
  const state = await getStoredState();
  await applyRules(enabled, state.blockedSites);
  await applyNotificationSettings(state.blockedSites);
  await storageSet({ blockingActive: enabled });
  console.log(`[FocusTimer Blocker] Website blocking active: ${enabled}`);
}

async function saveBlockedSites(blockedSites) {
  const state = await getStoredState();
  await applyRules(state.blockingActive, blockedSites);
  await applyNotificationSettings(blockedSites);
  await storageSet({ blockedSites });
  return blockedSites;
}

async function addBlockedSite(value) {
  const site = normalizeSite(value);
  const state = await getStoredState();

  if (state.blockedSites.includes(site)) {
    throw new Error(`${site} is already in your block list.`);
  }
  if (state.blockedSites.length >= MAX_BLOCKED_SITES) {
    throw new Error(`The block list can contain up to ${MAX_BLOCKED_SITES} websites.`);
  }

  const blockedSites = [...state.blockedSites, site];
  await saveBlockedSites(blockedSites);
  return { blockedSites };
}

async function removeBlockedSite(value) {
  const site = normalizeSite(value);
  const state = await getStoredState();
  const blockedSites = state.blockedSites.filter((savedSite) => savedSite !== site);

  if (blockedSites.length === state.blockedSites.length) {
    throw new Error(`${site} is not in your block list.`);
  }

  await saveBlockedSites(blockedSites);
  let warning;
  try {
    const pattern = notificationPattern(site);
    const hasSitePermission = await containsPermission({ origins: [pattern] });
    if (hasSitePermission) {
      const removed = await removePermission({ origins: [pattern] });
      if (!removed) {
        warning = `Could not revoke notification access for ${site}.`;
      }
    }

    const hasRemainingSitePermission = await Promise.all(
      blockedSites.map((blockedSite) => (
        containsPermission({ origins: [notificationPattern(blockedSite)] })
      ))
    );
    if (!hasRemainingSitePermission.includes(true)) {
      await removePermission({ permissions: ['contentSettings'] });
    }
  } catch (error) {
    console.error('[FocusTimer Blocker] Could not revoke site permissions:', error);
    warning = `The site was removed, but Chrome notification access could not be revoked: ${error.message}`;
  }

  return { blockedSites, warning };
}

function respondWithResult(promise, sendResponse) {
  promise
    .then((result) => sendResponse({ success: true, ...result }))
    .catch((error) => {
      console.error('[FocusTimer Blocker] Request failed:', error);
      sendResponse({ success: false, error: error.message });
    });
  return true;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'GET_STATE') {
    return respondWithResult(
      getStoredState().then(async (state) => ({
        ...state,
        notificationAccess: await getNotificationAccess(state.blockedSites)
      })),
      sendResponse
    );
  }

  if (message?.type === 'REFRESH') {
    return respondWithResult(
      (async () => {
        const state = await getStoredState();
        await applyRules(state.blockingActive, state.blockedSites);
        await applyNotificationSettings(state.blockedSites);
        return {
          ...state,
          notificationAccess: await getNotificationAccess(state.blockedSites)
        };
      })(),
      sendResponse
    );
  }

  if (message?.type === 'ADD_BLOCKED_SITE') {
    return respondWithResult(
      addBlockedSite(message.site),
      sendResponse
    );
  }

  if (message?.type === 'TOGGLE_BLOCKING') {
    return respondWithResult(
      (async () => {
        await setBlocking(Boolean(message.enable));
        const state = await getStoredState();
        return {
          ...state,
          notificationAccess: await getNotificationAccess(state.blockedSites)
        };
      })(),
      sendResponse
    );
  }

  if (message?.type === 'REMOVE_BLOCKED_SITE') {
    return respondWithResult(removeBlockedSite(message.site), sendResponse);
  }

  return false;
});

function connectWebSocket() {
  if (socket && socket.readyState <= WebSocket.OPEN) return;

  try {
    socket = new WebSocket(WS_URL);
  } catch (error) {
    console.error('[FocusTimer Blocker] Could not connect to the server:', error);
    scheduleReconnect();
    return;
  }

  socket.onopen = () => {
    console.log(`[FocusTimer Blocker] Connected to ${WS_URL}`);
    storageSet({ wsConnected: true }).catch((error) => {
      console.error('[FocusTimer Blocker] Could not save connection status:', error);
    });

    clearInterval(heartbeatInterval);
    heartbeatInterval = setInterval(() => {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: 'PING' }));
      }
    }, 20000);
  };

  socket.onmessage = (event) => {
    let data;
    try {
      data = JSON.parse(event.data);
    } catch (error) {
      console.error('[FocusTimer Blocker] Invalid server message:', error);
      return;
    }

    if (data.type === 'START_BLOCKING') {
      if (Array.isArray(data.blockedSites) && data.blockedSites.length > 0) {
        saveBlockedSites(data.blockedSites)
          .then(() => setBlocking(true))
          .catch((error) => console.error('[FocusTimer Blocker] Could not enable blocking:', error));
      } else {
        setBlocking(true).catch((error) => {
          console.error('[FocusTimer Blocker] Could not enable blocking:', error);
        });
      }
    } else if (data.type === 'STOP_BLOCKING') {
      setBlocking(false).catch((error) => {
        console.error('[FocusTimer Blocker] Could not disable blocking:', error);
      });
    } else if (data.type === 'UPDATE_BLOCKLIST') {
      if (Array.isArray(data.blockedSites)) {
        saveBlockedSites(data.blockedSites).catch((error) => {
          console.error('[FocusTimer Blocker] Could not update blocklist:', error);
        });
      }
    }
  };

  socket.onclose = () => {
    socket = null;
    clearInterval(heartbeatInterval);
    storageSet({ wsConnected: false }).catch((error) => {
      console.error('[FocusTimer Blocker] Could not save connection status:', error);
    });
    scheduleReconnect();
  };

  socket.onerror = (error) => {
    console.error('[FocusTimer Blocker] WebSocket error:', error);
    socket?.close();
  };
}

function scheduleReconnect() {
  if (reconnectTimeout) return;
  reconnectTimeout = setTimeout(() => {
    reconnectTimeout = null;
    connectWebSocket();
  }, 3000);
}

async function initialize() {
  const state = await getStoredState();
  await storageSet({ blockedSites: state.blockedSites });
  await applyRules(state.blockingActive, state.blockedSites);
  await applyNotificationSettings(state.blockedSites);
}

initialize().catch((error) => {
  console.error('[FocusTimer Blocker] Initialization failed:', error);
});
connectWebSocket();
