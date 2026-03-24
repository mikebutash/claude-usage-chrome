// Popup script for Claude Usage Tracker

// Theme management
let currentTheme = 'auto';

document.addEventListener('DOMContentLoaded', () => {
  initializeTheme();
  loadSettings();
  loadUsageData();
  
  // Settings toggle button
  document.getElementById('settings-toggle').addEventListener('click', () => {
    toggleSettings();
  });
  
  // Theme toggle button
  document.getElementById('theme-toggle').addEventListener('click', () => {
    toggleTheme();
  });
  
  // Refresh button
  document.getElementById('refresh').addEventListener('click', () => {
    document.getElementById('refresh').disabled = true;
    document.getElementById('refresh').textContent = '⟳';
    
    chrome.runtime.sendMessage({ action: 'refresh' }, (response) => {
      loadUsageData();
      document.getElementById('refresh').disabled = false;
      document.getElementById('refresh').textContent = '↻';
    });
  });
  
  // Save settings button
  document.getElementById('save-settings').addEventListener('click', () => {
    saveSettings();
  });
});

function toggleSettings() {
  const panel = document.getElementById('settings-panel');
  panel.classList.toggle('hidden');
}

function loadSettings() {
  chrome.storage.local.get({
    badgeMetric: 'five_hour'
  }, (settings) => {
    const radios = document.querySelectorAll('input[name="badge-metric"]');
    radios.forEach(radio => {
      radio.checked = (radio.value === settings.badgeMetric);
    });
  });
}

function saveSettings() {
  const selected = document.querySelector('input[name="badge-metric"]:checked');
  const settings = {
    badgeMetric: selected.value
  };
  
  chrome.storage.local.set(settings, () => {
    // Trigger badge update
    chrome.runtime.sendMessage({ action: 'refresh' });
    
    // Show feedback
    const btn = document.getElementById('save-settings');
    const originalText = btn.textContent;
    btn.textContent = '✓ Saved!';
    btn.style.background = '#4CAF50';
    
    setTimeout(() => {
      btn.textContent = originalText;
      btn.style.background = '';
      toggleSettings();
    }, 1000);
  });
}

function initializeTheme() {
  chrome.storage.local.get(['theme'], (result) => {
    currentTheme = result.theme || 'auto';
    applyTheme();
  });
}

function toggleTheme() {
  if (currentTheme === 'auto') {
    currentTheme = 'light';
  } else if (currentTheme === 'light') {
    currentTheme = 'dark';
  } else {
    currentTheme = 'auto';
  }
  
  chrome.storage.local.set({ theme: currentTheme });
  applyTheme();
}

function applyTheme() {
  const body = document.body;
  const themeBtn = document.getElementById('theme-toggle');
  
  body.classList.remove('light-theme', 'dark-theme');
  
  if (currentTheme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    body.classList.add(prefersDark ? 'dark-theme' : 'light-theme');
    themeBtn.textContent = '🌓';
  } else if (currentTheme === 'light') {
    body.classList.add('light-theme');
    themeBtn.textContent = '☀️';
  } else {
    body.classList.add('dark-theme');
    themeBtn.textContent = '🌙';
  }
}

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (currentTheme === 'auto') {
    applyTheme();
  }
});

function loadUsageData() {
  chrome.storage.local.get(['usageData', 'lastError'], (result) => {
    const loading = document.getElementById('loading');
    const error = document.getElementById('error');
    const content = document.getElementById('content');
    
    loading.classList.add('hidden');
    
    if (result.lastError && !result.usageData) {
      error.textContent = `Error: ${result.lastError}`;
      error.classList.remove('hidden');
      content.classList.add('hidden');
      return;
    }
    
    if (!result.usageData) {
      error.textContent = 'No usage data available. Please visit claude.ai first.';
      error.classList.remove('hidden');
      content.classList.add('hidden');
      return;
    }
    
    error.classList.add('hidden');
    content.classList.remove('hidden');
    
    displayUsageData(result.usageData);
  });
}

function displayUsageData(data) {
  if (data.plan_type) {
    const planBadge = document.getElementById('plan-type');
    planBadge.textContent = `Plan: ${data.plan_type.toUpperCase()}`;
    planBadge.className = 'plan-badge ' + data.plan_type;
  }

  if (data.five_hour) {
    updateUsageSection(
      'five-hour',
      data.five_hour.utilization,
      data.five_hour.resets_at
    );
  }
  
  if (data.seven_day_sonnet) {
    updateUsageSection(
      'sonnet',
      data.seven_day_sonnet.utilization,
      data.seven_day_sonnet.resets_at
    );
  }
  
  if (data.seven_day) {
    updateUsageSection(
      'overall',
      data.seven_day.utilization,
      data.seven_day.resets_at
    );
  }
  
  if (data.seven_day_opus) {
    document.getElementById('opus-section').classList.remove('hidden');
    updateUsageSection(
      'opus',
      data.seven_day_opus.utilization,
      data.seven_day_opus.resets_at
    );
  }
  
  if (data.last_updated) {
    const date = new Date(data.last_updated);
    document.getElementById('last-updated').textContent = 
      `Last updated: ${formatTime(date)}`;
  }
}

function updateUsageSection(prefix, utilization, resetsAt) {
  const percent = Math.round(utilization);
  const bar = document.getElementById(`${prefix}-bar`);
  const percentSpan = document.getElementById(`${prefix}-percent`);
  const resetSpan = document.getElementById(`${prefix}-reset`);
  
  bar.style.width = `${percent}%`;
  bar.className = 'usage-bar ' + getUsageClass(percent);
  
  percentSpan.textContent = `${percent}%`;
  percentSpan.className = 'usage-percent ' + getUsageClass(percent);
  
  if (resetsAt) {
    const resetDate = new Date(resetsAt);
    const timeUntil = getTimeUntil(resetDate);
    resetSpan.textContent = `Resets: ${timeUntil}`;
  }
}

function getUsageClass(percent) {
  if (percent >= 90) return 'critical';
  if (percent >= 70) return 'warning';
  if (percent >= 50) return 'caution';
  return 'good';
}

function getTimeUntil(date) {
  const now = new Date();
  const diff = date - now;
  
  if (diff < 0) return 'now';
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h`;
  }
  
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  
  return `${minutes}m`;
}

function formatTime(date) {
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) {
    return 'just now';
  }
  
  if (diff < 3600000) {
    const mins = Math.floor(diff / 60000);
    return `${mins} min${mins > 1 ? 's' : ''} ago`;
  }
  
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
