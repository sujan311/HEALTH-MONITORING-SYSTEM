// ========== CONSTANTS ==========
const API_BASE = 'http://localhost:5000/api';

// ========== AUTH HELPERS ==========
const getToken = () => localStorage.getItem('hms_token');
const getUser = () => JSON.parse(localStorage.getItem('hms_user') || 'null');
const setAuth = (token, user) => {
  localStorage.setItem('hms_token', token);
  localStorage.setItem('hms_user', JSON.stringify(user));
};
const clearAuth = () => {
  localStorage.removeItem('hms_token');
  localStorage.removeItem('hms_user');
};
const logout = () => { clearAuth(); window.location.href = '/login.html'; };

// ========== API FETCH ==========
const apiFetch = async (endpoint, options = {}) => {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers: { ...headers, ...options.headers } });
    const data = await res.json();
    if (res.status === 401) { clearAuth(); window.location.href = '/login.html'; return null; }
    return data;
  } catch (err) {
    console.error('API Error:', err);
    showToast('Connection error. Is the server running?', 'error');
    return null;
  }
};

// ========== TOAST ==========
const showToast = (message, type = 'info', duration = 3500) => {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.animation = 'slideIn 0.3s ease reverse'; setTimeout(() => toast.remove(), 300); }, duration);
};

// ========== GUARD ==========
const requireAuth = (allowedRoles = []) => {
  const token = getToken();
  const user = getUser();
  if (!token || !user) { window.location.href = '/login.html'; return null; }
  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    showToast('Access denied', 'error');
    setTimeout(() => redirectByRole(user.role), 1000);
    return null;
  }
  return user;
};

const redirectByRole = (role) => {
  const routes = { patient: '/patient_dashboard.html', doctor: '/doctor_dashboard.html', admin: '/admin_panel.html' };
  window.location.href = routes[role] || '/login.html';
};

// ========== SIDEBAR RENDER ==========
const renderSidebar = (activeItem) => {
  const user = getUser();
  if (!user) return;

  const navItems = {
    patient: [
      { icon: '📊', label: 'Dashboard', href: 'patient_dashboard.html', id: 'dashboard' },
      { icon: '➕', label: 'Add Health Data', href: 'add_health_data.html', id: 'add-data' },
      { icon: '📋', label: 'Health History', href: 'health_history.html', id: 'history' },
      { icon: '📄', label: 'My Report', href: 'patient_report.html', id: 'report' },
    ],
    doctor: [
      { icon: '📊', label: 'Dashboard', href: 'doctor_dashboard.html', id: 'dashboard' },
      { icon: '👥', label: 'My Patients', href: 'doctor_dashboard.html#patients', id: 'patients' },
      { icon: '🚨', label: 'Alerts', href: 'doctor_dashboard.html#alerts', id: 'alerts' },
    ],
    admin: [
      { icon: '📊', label: 'Dashboard', href: 'doctor_dashboard.html', id: 'dashboard' },
      { icon: '👥', label: 'All Patients', href: 'doctor_dashboard.html#patients', id: 'patients' },
      { icon: '🚨', label: 'Alerts', href: 'doctor_dashboard.html#alerts', id: 'alerts' },
      { icon: '⚙️', label: 'Admin Panel', href: 'admin_panel.html', id: 'admin' },
    ]
  };

  const items = navItems[user.role] || navItems.patient;
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  sidebar.innerHTML = `
    <div class="sidebar-logo">
      <div class="logo-icon">❤️</div>
      <div class="logo-text">Health<span>Monitor</span></div>
    </div>
    <nav class="sidebar-nav">
      <div class="nav-section-label">Menu</div>
      ${items.map(item => `
        <a href="${item.href}" class="nav-item ${activeItem === item.id ? 'active' : ''}">
          <span class="nav-icon">${item.icon}</span>
          <span>${item.label}</span>
        </a>
      `).join('')}
    </nav>
    <div class="sidebar-footer">
      <div class="user-info">
        <div class="user-avatar">${user.name.charAt(0).toUpperCase()}</div>
        <div class="user-meta">
          <div class="user-name">${user.name}</div>
          <div class="user-role">${user.role.charAt(0).toUpperCase() + user.role.slice(1)}</div>
        </div>
      </div>
      <button class="btn-logout" onclick="logout()">🚪 Logout</button>
    </div>
  `;
};

// ========== FORMAT HELPERS ==========
const formatDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const formatDateTime = (d) => new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const formatTime = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

const statusBadge = (status) => {
  const map = { normal: 'badge-normal', high: 'badge-alert', elevated: 'badge-alert', low: 'badge-alert', critical: 'badge-alert' };
  return `<span class="badge ${map[status] || ''}">${status || 'N/A'}</span>`;
};

const getStatusColor = (status) => {
  const map = { normal: 'var(--success)', high: 'var(--warning)', elevated: 'var(--warning)', low: 'var(--danger)', critical: 'var(--danger)' };
  return map[status] || 'var(--text3)';
};

// ========== CHART HELPER ==========
const createLineChart = (canvasId, labels, datasets, yLabel = '') => {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;
  if (ctx._chart) ctx._chart.destroy();

  const chart = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'top', labels: { color: '#94a3b8', font: { size: 11 }, boxWidth: 12 } },
        tooltip: {
          backgroundColor: '#1c2840',
          borderColor: '#1f2d45',
          borderWidth: 1,
          titleColor: '#e2e8f0',
          bodyColor: '#94a3b8',
        }
      },
      scales: {
        x: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: 'rgba(31,45,69,0.5)' } },
        y: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: 'rgba(31,45,69,0.5)' }, title: { display: !!yLabel, text: yLabel, color: '#64748b', font: { size: 10 } } }
      }
    }
  });
  ctx._chart = chart;
  return chart;
};

const chartDataset = (label, data, color) => ({
  label, data,
  borderColor: color,
  backgroundColor: color.replace(')', ', 0.08)').replace('rgb', 'rgba'),
  fill: true,
  tension: 0.4,
  pointBackgroundColor: color,
  pointRadius: 3,
  pointHoverRadius: 5,
  borderWidth: 2,
});

// ========== MOBILE SIDEBAR TOGGLE ==========
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');
  if (toggle && sidebar) {
    toggle.addEventListener('click', () => sidebar.classList.toggle('open'));
  }
});