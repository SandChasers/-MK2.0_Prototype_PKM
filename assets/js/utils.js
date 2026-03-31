// ── Auth guard ──────────────────────────────
function requireLogin(redirectTo = '../login.html') {
  if (!localStorage.getItem('qcare_login')) {
    window.location.href = redirectTo;
  }
}

function requireRole(role, redirectTo = '../login.html') {
  if (!localStorage.getItem('qcare_login')) {
    window.location.href = redirectTo;
    return false;
  }
  const userRole = localStorage.getItem('qcare_role') || 'petugas';
  if (userRole !== role) {
    window.location.href = redirectTo;
    return false;
  }
  return true;
}

function setLogin(displayName = 'Petugas RS Demo', role = 'petugas') {
  localStorage.setItem('qcare_login', 'true');
  localStorage.setItem('qcare_user', displayName);
  localStorage.setItem('qcare_role', role);
  localStorage.setItem('qcare_login_time', new Date().toISOString());
}

function logout() {
  localStorage.removeItem('qcare_login');
  localStorage.removeItem('qcare_user');
  localStorage.removeItem('qcare_role');
  localStorage.removeItem('qcare_login_time');
  window.location.href = '../index.html';
}

function getLoggedUser() {
  return localStorage.getItem('qcare_user') || 'User';
}

function getUserRole() {
  return localStorage.getItem('qcare_role') || 'petugas';
}

// ── URL Params ──────────────────────────────
function getUrlParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

// ── Formatting ──────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric'
  });
}

function formatDateShort(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}

function getInitials(name) {
  return name
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function calculateAge(dateStr) {
  const bday = new Date(dateStr);
  const today = new Date();
  let age = today.getFullYear() - bday.getFullYear();
  const m = today.getMonth() - bday.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < bday.getDate())) age--;
  return age;
}

// ── Recent Scans localStorage ──────────────
const RECENT_KEY = 'qcare_recent_scans';

function addRecentScan(patient) {
  let recents = getRecentScans();
  recents = recents.filter(r => r.id !== patient.id);
  recents.unshift({ id: patient.id, nama: patient.nama, time: new Date().toISOString() });
  if (recents.length > 5) recents = recents.slice(0, 5);
  localStorage.setItem(RECENT_KEY, JSON.stringify(recents));
}

function getRecentScans() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch { return []; }
}

// ── Render: Patient List Card ──────────────
function renderPatientCard(patient) {
  const initials = getInitials(patient.nama);
  const age = calculateAge(patient.tanggal_lahir);
  const visits = patient.riwayat.length;
  
  // Check if patient has examination results from doctor
  const examinations = getExaminations(patient.id);
  const hasExamResults = examinations && examinations.length > 0;

  return `
    <a href="patient.html?id=${patient.id}" class="patient-card" id="card-${patient.id}" style="position:relative;">
      ${hasExamResults ? `
        <div style="position:absolute;top:8px;right:8px;background:rgba(81, 207, 102, 0.15);border:1px solid rgba(81, 207, 102, 0.3);color:#51CF66;padding:4px 8px;border-radius:4px;font-size:0.7rem;font-weight:600;display:flex;align-items:center;gap:4px;">
          <i class="bi bi-check-circle-fill"></i>
          <span>Examined</span>
        </div>
      ` : ''}
      <div class="patient-avatar">${initials}</div>
      <div class="patient-info">
        <div class="patient-name">${patient.nama}</div>
        <div class="patient-meta">
          <span><i class="bi bi-person-vcard me-1"></i>${patient.id}</span>
          <span><i class="bi bi-calendar2 me-1"></i>${age} tahun</span>
          <span><i class="bi bi-gender-${patient.jenis_kelamin === 'Laki-laki' ? 'male' : 'female'} me-1"></i>${patient.jenis_kelamin}</span>
        </div>
      </div>
      <div class="d-flex align-items-center gap-2">
        <span class="patient-badge">${visits} kunjungan</span>
        <i class="bi bi-chevron-right text-muted-qcare"></i>
      </div>
    </a>`;
}

// ── Render: Info Item ──────────────────────
function renderInfoItem(label, value) {
  return `
    <div class="info-item">
      <div class="lbl">${label}</div>
      <div class="val">${value}</div>
    </div>`;
}

// ── Render: History Table ──────────────────
function renderHistoryTable(riwayat) {
  if (!riwayat || riwayat.length === 0) {
    return `<tr><td colspan="4" class="text-center py-4 text-muted-qcare">Belum ada riwayat kunjungan</td></tr>`;
  }

  return riwayat
    .sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal))
    .map((r, i) => `
      <tr>
        <td><span class="date-badge">${formatDateShort(r.tanggal)}</span></td>
        <td><span class="diagnosa-badge">${r.diagnosa}</span></td>
        <td>${r.tindakan}</td>
        <td><i class="bi bi-person-badge me-1 text-primary-qcare"></i>${r.dokter}</td>
      </tr>`)
    .join('');
}

// ── Render: Caregiver Table ────────────────
function renderCaregiverTable(caregivers) {
  if (!caregivers || caregivers.length === 0) {
    return `<tr><td colspan="3" class="text-center py-4 text-muted-qcare">Belum ada data penanggung jawab</td></tr>`;
  }

  return caregivers
    .map((c, i) => `
      <tr>
        <td><i class="bi bi-person-fill me-2" style="color:var(--secondary);"></i>${c.nama}</td>
        <td><span style="background:rgba(132,94,247,0.12);border:1px solid rgba(132,94,247,0.2);color:#A78BFA;padding:4px 12px;border-radius:6px;font-size:0.85rem;">${c.hubungan}</span></td>
        <td><i class="bi bi-telephone-fill me-2" style="color:var(--primary);"></i><a href="tel:${c.no_telp}" style="color:var(--text-white);text-decoration:none;hover-style:underline;">${c.no_telp}</a></td>
      </tr>`)
    .join('');
}

// ── Show toast ─────────────────────────────
function showToast(message, type = 'success') {
  const existing = document.getElementById('qcare-toast');
  if (existing) existing.remove();

  const colors = {
    success: 'var(--primary)',
    error: 'var(--danger)',
    info: 'var(--secondary)'
  };

  const toast = document.createElement('div');
  toast.id = 'qcare-toast';
  toast.style.cssText = `
    position: fixed; bottom: 24px; right: 24px; z-index: 9999;
    background: var(--bg-card2); border: 1px solid ${colors[type]};
    color: var(--text-white); border-radius: 12px; padding: 14px 20px;
    font-size: 0.9rem; font-weight: 500; box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    display: flex; align-items: center; gap: 10px;
    animation: slideInToast 0.3s ease; max-width: 320px;
    font-family: 'Inter', sans-serif;
  `;

  const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
  toast.innerHTML = `
    <span style="color:${colors[type]};font-weight:700;font-size:1.1rem;">${icon}</span>
    ${message}`;

  const style = document.createElement('style');
  style.textContent = `@keyframes slideInToast { from { opacity:0; transform:translateX(30px); } to { opacity:1; transform:translateX(0); } }`;
  document.head.appendChild(style);
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// ── Navbar helpers ─────────────────────────
function renderNavbar(activePage) {
  const user = getLoggedUser();
  const role = getUserRole();
  
  // Different pages based on role
  let pages = [];
  let homeHref = 'dashboard.html';
  
  if (role === 'dokter') {
    homeHref = 'doctor-dashboard.html';
    pages = [
      { id: 'doctor-dashboard', href: 'doctor-dashboard.html', icon: 'bi-grid', label: 'Dashboard' },
    ];
  } else {
    homeHref = 'dashboard.html';
    pages = [
      { id: 'dashboard',   href: 'dashboard.html',   icon: 'bi-grid', label: 'Dashboard' },
      { id: 'scan',        href: 'scan.html',        icon: 'bi-qr-code-scan', label: 'Scan QR' },
      { id: 'add-patient', href: 'add-patient.html', icon: 'bi-person-plus', label: 'Tambah Pasien' },
    ];
  }

  const currentTheme = getTheme();
  const themeIcon = currentTheme === 'dark' ? 'bi-sun-fill' : 'bi-moon-fill';

  const navLinks = pages.map(p => `
    <li class="nav-item">
      <a class="nav-link ${activePage === p.id ? 'active' : ''}" href="${p.href}">
        <i class="bi ${p.icon} me-1"></i>${p.label}
      </a>
    </li>`).join('');

  return `
    <nav class="qcare-navbar navbar navbar-expand-lg" id="main-navbar">
      <div class="container">
        <a class="navbar-brand" href="${homeHref}">Q<span>-CARE</span></a>
        <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu"
          style="color:var(--text-muted)">
          <i class="bi bi-list" style="font-size:1.5rem"></i>
        </button>
        <div class="collapse navbar-collapse" id="navMenu">
          <ul class="navbar-nav me-auto ms-4">${navLinks}</ul>
          <div class="d-flex align-items-center gap-3">
            <button class="btn-theme-toggle" onclick="toggleTheme()" title="Toggle theme">
              <i class="bi ${themeIcon}"></i>
            </button>
            <span style="color:var(--text-muted);font-size:0.85rem">
              <i class="bi bi-person-circle me-1"></i>${user}
            </span>
            <button class="btn-logout" onclick="logout()">
              <i class="bi bi-box-arrow-right me-1"></i>Logout
            </button>
          </div>
        </div>
      </div>
    </nav>`;
}

// ── Theme Management ───────────────────────
function initTheme() {
  const savedTheme = localStorage.getItem('qcare_theme') || 'dark';
  setTheme(savedTheme);
}

function getTheme() {
  return localStorage.getItem('qcare_theme') || 'dark';
}

function setTheme(theme) {
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('qcare_theme', theme);
  }
}

function toggleTheme() {
  const currentTheme = getTheme();
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  setTheme(newTheme);
  location.reload();
}

// ── QR Code Generator ──────────────────────
async function generateQRCode(urlText, elementId) {
  // Dynamically load qrcode.js library if not already loaded
  if (typeof QRCode === 'undefined') {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    document.head.appendChild(script);
    
    return new Promise((resolve) => {
      script.onload = () => {
        const element = document.getElementById(elementId);
        if (element) {
          element.innerHTML = '';
          new QRCode(element, {
            text: urlText,
            width: 200,
            height: 200,
            colorDark: '#000000',
            colorLight: '#ffffff',
          });
        }
        resolve();
      };
    });
  } else {
    // Library already loaded
    const element = document.getElementById(elementId);
    if (element) {
      element.innerHTML = '';
      new QRCode(element, {
        text: urlText,
        width: 200,
        height: 200,
        colorDark: '#000000',
        colorLight: '#ffffff',
      });
    }
  }
}
