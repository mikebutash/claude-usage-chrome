// Background service worker for Claude usage tracking

const ORGS_ENDPOINT = 'https://claude.ai/api/organizations';
const POLL_INTERVAL = 5; // minutes

async function getOrgInfo() {
  // Return cached info if available
  const stored = await chrome.storage.local.get({ orgId: null, planType: null });
  if (stored.orgId) return { orgId: stored.orgId, planType: stored.planType };

  const response = await fetch(ORGS_ENDPOINT, {
    credentials: 'include',
    headers: { 'Accept': 'application/json' }
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch organizations: HTTP ${response.status}`);
  }

  const orgs = await response.json();
  if (!orgs || orgs.length === 0) {
    throw new Error('No Claude organizations found. Please log in at claude.ai.');
  }

  const org = orgs[0];
  const orgId = org.uuid;
  const planType = parsePlanType(org.capabilities || []);
  await chrome.storage.local.set({ orgId, planType });
  return { orgId, planType };
}

function parsePlanType(capabilities) {
  const planMap = {
    'claude_pro':        'Pro',
    'claude_team':       'Team',
    'claude_enterprise': 'Enterprise',
    'max5x':             'Max 5x',
    'max20x':            'Max 20x',
  };
  for (const cap of capabilities) {
    if (planMap[cap]) return planMap[cap];
  }
  return 'Free';
}

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  console.log('Claude Usage Tracker installed');
  
  // Fetch immediately
  fetchUsageData();
  
  // Set up periodic alarm
  chrome.alarms.create('fetchUsage', { periodInMinutes: POLL_INTERVAL });
});

// Listen for alarm
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'fetchUsage') {
    fetchUsageData();
  }
});

// Fetch usage data from API
async function fetchUsageData() {
  try {
    console.log('Fetching Claude usage data...');

    const { orgId, planType } = await getOrgInfo();
    const usageEndpoint = `https://claude.ai/api/organizations/${orgId}/usage`;

    const response = await fetch(usageEndpoint, {
      credentials: 'include',
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    // Add timestamp
    const usageData = {
      ...data,
      last_updated: new Date().toISOString(),
      organization_id: orgId,
      plan_type: planType
    };
    
    // Store in chrome.storage
    await chrome.storage.local.set({ usageData });
    
    // Update badge
    updateBadge(usageData);
    
    console.log('Usage data updated:', usageData);
    
  } catch (error) {
    console.error('Failed to fetch usage data:', error);
    
    // Store error state
    await chrome.storage.local.set({ 
      usageData: null,
      lastError: error.message,
      last_updated: new Date().toISOString()
    });
    
    // Show error badge
    chrome.action.setBadgeText({ text: '!' });
    chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });
    chrome.action.setTitle({ title: 'Error fetching usage data' });
  }
}

// Update extension badge based on selected metric
async function updateBadge(data) {
  // Get badge metric setting
  const settings = await chrome.storage.local.get({
    badgeMetric: 'five_hour'
  });
  
  let percent = 0;
  let label = '';
  
  // Get the selected metric
  if (settings.badgeMetric === 'five_hour' && data.five_hour) {
    percent = Math.round(data.five_hour.utilization);
    label = '5-Hour';
  } else if (settings.badgeMetric === 'sonnet' && data.seven_day_sonnet) {
    percent = Math.round(data.seven_day_sonnet.utilization);
    label = 'Sonnet';
  } else if (settings.badgeMetric === 'overall' && data.seven_day) {
    percent = Math.round(data.seven_day.utilization);
    label = 'Overall';
  }
  
  // Set badge
  chrome.action.setBadgeText({ text: percent + '%' });
  chrome.action.setBadgeBackgroundColor({ color: getColorForPercent(percent) });
  chrome.action.setTitle({ title: `Claude Usage - ${label}: ${percent}%` });
}

// Get color based on usage percentage
function getColorForPercent(percent) {
  if (percent >= 90) return '#F44336'; // Red
  if (percent >= 70) return '#FF9800'; // Orange
  if (percent >= 50) return '#FFC107'; // Yellow
  return '#4CAF50'; // Green
}

// Handle messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'refresh') {
    fetchUsageData().then(() => {
      chrome.storage.local.get(['usageData'], (result) => {
        sendResponse(result.usageData);
      });
    });
    return true; // Async response
  }
});

// Fetch on startup
fetchUsageData();
