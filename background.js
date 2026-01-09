// Background service worker for Claude usage tracking

const USAGE_ENDPOINT = 'https://claude.ai/api/organizations/YOUR_ORG_ID/usage';
const POLL_INTERVAL = 5; // minutes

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
    
    // Update badge with custom icon showing multiple metrics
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
  }
}

// Update extension badge with custom icon showing multiple values
async function updateBadge(data) {
  // Get display settings
  const settings = await chrome.storage.local.get({
    showFiveHour: true,
    showSonnet: true,
    showOverall: true
  });
  
  // Collect values to display
  const values = [];
  
  if (settings.showFiveHour && data.five_hour) {
    values.push({
      label: '5h',
      percent: Math.round(data.five_hour.utilization),
      color: getColorForPercent(data.five_hour.utilization)
    });
  }
  
  if (settings.showSonnet && data.seven_day_sonnet) {
    values.push({
      label: 'S',
      percent: Math.round(data.seven_day_sonnet.utilization),
      color: getColorForPercent(data.seven_day_sonnet.utilization)
    });
  }
  
  if (settings.showOverall && data.seven_day) {
    values.push({
      label: '7d',
      percent: Math.round(data.seven_day.utilization),
      color: getColorForPercent(data.seven_day.utilization)
    });
  }
  
  // Draw custom icon
  if (values.length > 0) {
    drawCustomIcon(values);
  } else {
    // Reset to default icon if no values selected
    chrome.action.setIcon({ path: 'icons/icon128.png' });
  }
}

// Get color based on usage percentage
function getColorForPercent(percent) {
  if (percent >= 90) return '#F44336'; // Red
  if (percent >= 70) return '#FF9800'; // Orange
  if (percent >= 50) return '#FFC107'; // Yellow
  return '#4CAF50'; // Green
}

// Draw custom icon with multiple values
function drawCustomIcon(values) {
  const canvas = new OffscreenCanvas(128, 128);
  const ctx = canvas.getContext('2d');
  
  // Clear canvas
  ctx.clearRect(0, 0, 128, 128);
  
  // Background circle
  ctx.fillStyle = '#CC785C'; // Claude orange
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, 2 * Math.PI);
  ctx.fill();
  
  // Calculate layout
  const count = values.length;
  const rowHeight = 100 / count;
  const startY = 20;
  
  // Draw each value
  values.forEach((val, idx) => {
    const y = startY + (idx * rowHeight);
    
    // Value text (large)
    ctx.fillStyle = val.color;
    ctx.font = 'bold 32px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${val.percent}%`, 64, y + 10);
    
    // Label text (small)
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '16px Arial';
    ctx.fillText(val.label, 64, y + 30);
  });
  
  // Convert to ImageData and set as icon
  const imageData = ctx.getImageData(0, 0, 128, 128);
  chrome.action.setIcon({ imageData: imageData });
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
