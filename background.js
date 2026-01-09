// Background service worker for Claude usage tracking

const USAGE_ENDPOINT = 'https://claude.ai/api/organizations/YOUR_ORG_ID/usage';
const POLL_INTERVAL = 5; // minutes
const DATA_FILE_PATH = '.local/share/claude-usage/stats.json';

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
    
    const response = await fetch(USAGE_ENDPOINT, {
      credentials: 'include', // Include cookies
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    // Add timestamp
    const usageData = {
      ...data,
      last_updated: new Date().toISOString(),
      organization_id: extractOrgId(USAGE_ENDPOINT)
    };
    
    // Store in chrome.storage
    await chrome.storage.local.set({ usageData });
    
    // Update badge with primary metric (Sonnet usage)
    updateBadge(usageData);
    
    // Write to file for KDE widget
    await writeToFile(usageData);
    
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
  }
}

// Update extension badge
function updateBadge(data) {
  // Primary metric: Sonnet 7-day usage
  let text = '';
  let color = '#4CAF50'; // Green
  
  if (data.seven_day_sonnet) {
    const util = Math.round(data.seven_day_sonnet.utilization);
    text = `${util}%`;
    
    // Color based on usage
    if (util >= 90) {
      color = '#F44336'; // Red
    } else if (util >= 70) {
      color = '#FF9800'; // Orange
    } else if (util >= 50) {
      color = '#FFC107'; // Yellow
    }
  } else if (data.seven_day) {
    const util = Math.round(data.seven_day.utilization);
    text = `${util}%`;
  }
  
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
}

// Write data to file for external consumption (KDE widget)
async function writeToFile(data) {
  try {
    // Create JSON blob
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    
    // Use Downloads API to write to home directory
    // Note: This will trigger a download, but we'll use a specific path
    const url = URL.createObjectURL(blob);
    
    await chrome.downloads.download({
      url: url,
      filename: DATA_FILE_PATH,
      conflictAction: 'overwrite',
      saveAs: false
    });
    
    URL.revokeObjectURL(url);
    
    console.log('Data written to:', DATA_FILE_PATH);
  } catch (error) {
    console.error('Failed to write file:', error);
    // Non-fatal - extension still works without file export
  }
}

// Extract org ID from endpoint URL
function extractOrgId(url) {
  const match = url.match(/organizations\/([^\/]+)/);
  return match ? match[1] : null;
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
