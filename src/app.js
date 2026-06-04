const BRANCHES = ['Malvern East', 'Chadstone', 'Carnegie', 'Glen Waverley'];
const REWARD_STAMPS = 10;
const STORAGE_KEY = 'coffee-ministry-loyalty-state-v1';

const defaultState = {
  customers: [{ id: 'CM-1001', name: 'Mia Chen', email: 'mia@example.com', phone: '0400 123 456', password: 'coffee123', stamps: 7, rewards: 0, branch: 'Malvern East', joinedAt: '2026-05-20' }],
  staff: [{ id: 'ST-001', name: 'Alex Staff', email: 'staff@coffeeministry.local', password: 'staff123', branch: 'Malvern East', active: true }],
  admins: [{ email: 'admin@coffeeministry.local', password: 'admin123', name: 'Coffee Ministry Admin' }],
  scans: [
    { id: 'SC-001', customerId: 'CM-1001', staffId: 'ST-001', branch: 'Malvern East', type: 'stamp', date: '2026-06-01T09:10:00.000Z' },
    { id: 'SC-002', customerId: 'CM-1001', staffId: 'ST-001', branch: 'Malvern East', type: 'stamp', date: '2026-06-02T10:25:00.000Z' },
  ],
};

let state = loadState();
let session = null;
let authTab = 'customer';
let customerMode = 'register';
let notice = '';

function loadState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultState;
  } catch (error) {
    return defaultState;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Date.now().toString().slice(-4)}`;
}

function icon(name) {
  const icons = { coffee: '☕', user: '👤', staff: '🏪', admin: '🛡️', qr: '▦', stamp: '●', report: '📊', camera: '📷', gift: '🎁', branch: '🏢', plus: '+', logout: '↪', ban: '⊘' };
  return `<span class="icon">${icons[name] || '•'}</span>`;
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]));
}

function branchesOptions(selected) {
  return BRANCHES.map((branch) => `<option ${branch === selected ? 'selected' : ''}>${branch}</option>`).join('');
}

function qrArtwork(value) {
  const chars = value.split('').map((char) => char.charCodeAt(0));
  const cells = Array.from({ length: 121 }, (_, index) => {
    const seed = chars[index % chars.length] || 17;
    const row = Math.floor(index / 11);
    const col = index % 11;
    const finder = (row < 3 && col < 3) || (row < 3 && col > 7) || (row > 7 && col < 3);
    return `<span class="${finder || ((seed * (index + 3) + row * 11 + col * 7) % 5 < 2) ? 'active' : ''}"></span>`;
  }).join('');
  return `<div class="qr" aria-label="Unique customer QR code ${escapeHtml(value)}"><div class="qr-grid">${cells}</div><strong>${escapeHtml(value)}</strong><small>Scan or enter this code at the counter</small></div>`;
}

function render() {
  document.getElementById('app').innerHTML = `
    <header class="hero">
      <div><span class="eyebrow">${icon('coffee')} Coffee Ministry</span><h1>Digital loyalty card for every branch.</h1><p>Customers register, log in, show a unique QR code, and earn a signed stamp every time staff scan them. Ten stamps unlock a free coffee.</p></div>
      <div class="hero-card"><div class="mini-card front">COFFEE MINISTRY</div><div class="mini-card back">${Array.from({ length: 10 }, (_, i) => `<span>${i === 9 ? 'FREE' : '✓'}</span>`).join('')}</div></div>
    </header>
    ${notice ? `<div class="notice">✓ ${escapeHtml(notice)}</div>` : ''}
    ${session ? dashboard() : authScreen()}`;
}

function authScreen() {
  return `<div class="auth-shell"><nav class="tabs" aria-label="Login areas">${['customer', 'staff', 'admin'].map((tab) => `<button data-tab="${tab}" class="${authTab === tab ? 'selected' : ''}">${tab}</button>`).join('')}</nav>${authTab === 'customer' ? customerAuth() : roleLogin(authTab)}</div>`;
}

function customerAuth() {
  if (customerMode === 'login') return loginCard('Customer access', 'Registration is required before customers can log in.', 'user', `<div class="segmented"><button data-mode="register">Register</button><button class="selected" data-mode="login">Login</button></div>${loginForm('customer', 'mia@example.com / coffee123')}`);
  return loginCard('Customer access', 'Registration is required before customers can log in.', 'user', `
    <div class="segmented"><button class="selected" data-mode="register">Register</button><button data-mode="login">Login</button></div>
    <form id="register-customer">
      <input required name="name" placeholder="Full name" />
      <input required name="email" type="email" placeholder="Email" />
      <input required name="phone" placeholder="Phone" />
      <input required minlength="6" name="password" type="password" placeholder="Password" />
      <select name="branch">${branchesOptions(BRANCHES[0])}</select>
      <button class="primary" type="submit">Create loyalty account</button>
    </form>`);
}

function roleLogin(role) {
  const details = {
    staff: ['Staff login', 'Scan customer QR codes and issue branch stamps.', 'staff', 'staff@coffeeministry.local / staff123'],
    admin: ['Admin login', 'Register staff, revoke access, and view branch reports.', 'admin', 'admin@coffeeministry.local / admin123'],
  }[role];
  return loginCard(details[0], details[1], details[2], loginForm(role, details[3]));
}

function loginCard(title, subtitle, iconName, content) {
  return `<section class="login-card"><div class="login-icon">${icon(iconName)}</div><h2>${title}</h2><p>${subtitle}</p>${content}</section>`;
}

function loginForm(role, demo) {
  return `<form data-login="${role}"><input required name="email" type="email" placeholder="Email" /><input required name="password" type="password" placeholder="Password" /><button class="primary" type="submit">Login</button><small class="demo">Demo: ${demo}</small></form>`;
}

function dashboard() {
  if (session.role === 'customer') return customerDashboard(state.customers.find((customer) => customer.id === session.id));
  if (session.role === 'staff') return staffDashboard(state.staff.find((staff) => staff.id === session.id));
  return adminDashboard();
}

function topBar(title, subtitle) {
  return `<div class="topbar"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div><button class="ghost" data-action="logout">${icon('logout')} Logout</button></div>`;
}

function customerDashboard(customer) {
  const stamps = Array.from({ length: REWARD_STAMPS }, (_, index) => `<div class="stamp ${index < customer.stamps ? 'filled' : ''}">${index < customer.stamps ? 'CM' : index + 1}</div>`).join('');
  const activity = state.scans.filter((scan) => scan.customerId === customer.id).slice(0, 5).map((scan) => `<div><span>${scan.type === 'reward' ? 'Free coffee unlocked' : 'Stamp added'}</span><small>${scan.branch} · ${new Date(scan.date).toLocaleString()}</small></div>`).join('') || '<p>No scans yet.</p>';
  return `<section class="dashboard">${topBar(`Welcome, ${customer.name}`, `${customer.branch} branch · ${customer.stamps}/${REWARD_STAMPS} stamps`)}<div class="grid two"><article class="panel stamp-panel"><div class="panel-title">${icon('stamp')} Stamp card</div><div class="stamp-grid">${stamps}</div><div class="reward-banner">${icon('gift')} ${customer.rewards} free coffee reward${customer.rewards === 1 ? '' : 's'} earned</div></article><article class="panel qr-panel"><div class="panel-title">${icon('qr')} Your unique QR code</div>${qrArtwork(customer.id)}</article></div><article class="panel"><div class="panel-title">${icon('report')} Recent activity</div><div class="activity-list">${activity}</div></article></section>`;
}

function staffDashboard(staff) {
  const firstCustomer = state.customers[0]?.id || '';
  return `<section class="dashboard">${topBar(`Staff: ${staff.name}`, `${staff.branch} branch scanner`)}<div class="grid two"><article class="panel scanner"><div class="panel-title">${icon('camera')} Scan customer QR</div><div class="camera-box">${icon('qr')}<span>Camera scanner placeholder</span></div><p>Use the customer QR code value below for this prototype. In production this screen can connect to the device camera.</p><input id="scan-code" placeholder="Customer QR code e.g. CM-1001" value="${firstCustomer}" /><button class="primary" data-action="scan">Scan & stamp</button></article><article class="panel" id="customer-found">${customerFound(firstCustomer)}</article></div></section>`;
}

function customerFound(code) {
  const customer = state.customers.find((item) => item.id === code.trim());
  if (!customer) return `<div class="panel-title">${icon('user')} Customer found</div><p>No active customer found for that QR code.</p>`;
  return `<div class="panel-title">${icon('user')} Customer found</div><div class="customer-found"><h3>${escapeHtml(customer.name)}</h3><p>${customer.id}</p><div class="progress"><span style="width:${(customer.stamps / REWARD_STAMPS) * 100}%"></span></div><strong>${customer.stamps}/${REWARD_STAMPS} stamps</strong>${customer.stamps === REWARD_STAMPS - 1 ? `<div class="reward-banner">${icon('gift')} Next scan gives a free coffee</div>` : ''}</div>`;
}

function adminDashboard() {
  const staffRows = state.staff.map((member) => `<div><span><strong>${escapeHtml(member.name)}</strong><small>${escapeHtml(member.email)} · ${member.branch}</small></span><button class="${member.active ? 'danger' : 'ghost'}" data-toggle-staff="${member.id}">${member.active ? icon('ban') + ' Revoke' : '✓ Restore'}</button></div>`).join('');
  const reports = BRANCHES.map((branch) => {
    const branchScans = state.scans.filter((scan) => scan.branch === branch);
    const values = { Customers: state.customers.filter((customer) => customer.branch === branch).length, Stamps: branchScans.filter((scan) => scan.type === 'stamp').length, 'Free coffees': branchScans.filter((scan) => scan.type === 'reward').length, 'Active staff': state.staff.filter((staff) => staff.branch === branch && staff.active).length };
    return `<div class="report-card"><h3>${branch}</h3><dl>${Object.entries(values).map(([key, value]) => `<dt>${key}</dt><dd>${value}</dd>`).join('')}</dl></div>`;
  }).join('');
  return `<section class="dashboard">${topBar('Admin console', 'Manage multi-branch staff access and reporting')}<div class="grid two"><article class="panel"><div class="panel-title">${icon('plus')} Register staff login</div><form id="create-staff"><input required name="name" placeholder="Staff name" /><input required name="email" type="email" placeholder="Staff email" /><input required minlength="6" name="password" type="password" placeholder="Temporary password" /><select name="branch">${branchesOptions(BRANCHES[0])}</select><button class="primary" type="submit">Create staff</button></form></article><article class="panel"><div class="panel-title">${icon('branch')} Staff access</div><div class="staff-list">${staffRows}</div></article></div><article class="panel"><div class="panel-title">${icon('report')} Branch reports</div><div class="report-grid">${reports}</div></article></section>`;
}

function login(role, email, password) {
  const collection = role === 'customer' ? state.customers : role === 'staff' ? state.staff : state.admins;
  const user = collection.find((item) => item.email.toLowerCase() === email.toLowerCase() && item.password === password);
  if (!user) return setNotice('Login failed. Check the demo credentials or register as a customer.');
  if (role === 'staff' && !user.active) return setNotice('This staff login has been revoked by admin.');
  notice = '';
  session = { role, id: user.id || user.email };
  render();
}

function setNotice(message) {
  notice = message;
  render();
}

function formValues(form) {
  return Object.fromEntries(new FormData(form).entries());
}

document.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.dataset.login) {
    const values = formValues(form);
    login(form.dataset.login, values.email, values.password);
  }
  if (form.id === 'register-customer') {
    const values = formValues(form);
    if (state.customers.some((customer) => customer.email.toLowerCase() === values.email.toLowerCase())) return setNotice('A customer already exists with this email.');
    const customer = { id: createId('CM'), ...values, stamps: 0, rewards: 0, joinedAt: new Date().toISOString().slice(0, 10) };
    state.customers.unshift(customer);
    saveState();
    notice = 'Registration complete. Your digital stamp card is ready.';
    session = { role: 'customer', id: customer.id };
    render();
  }
  if (form.id === 'create-staff') {
    const values = formValues(form);
    if (state.staff.some((staff) => staff.email.toLowerCase() === values.email.toLowerCase())) return setNotice('A staff login already exists with this email.');
    state.staff.unshift({ id: createId('ST'), ...values, active: true });
    saveState();
    setNotice('Staff login created.');
  }
});

document.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]')?.dataset.tab;
  if (tab) { authTab = tab; notice = ''; render(); }
  const mode = event.target.closest('[data-mode]')?.dataset.mode;
  if (mode) { customerMode = mode; render(); }
  if (event.target.closest('[data-action="logout"]')) { session = null; render(); }
  if (event.target.closest('[data-action="scan"]')) {
    const staff = state.staff.find((member) => member.id === session.id);
    const code = document.getElementById('scan-code').value.trim();
    const customer = state.customers.find((item) => item.id === code);
    if (!customer) return setNotice('Customer QR code not found.');
    const completed = customer.stamps + 1 >= REWARD_STAMPS;
    customer.stamps = completed ? 0 : customer.stamps + 1;
    customer.rewards += completed ? 1 : 0;
    customer.branch = staff.branch;
    state.scans.unshift({ id: createId('SC'), customerId: customer.id, staffId: staff.id, branch: staff.branch, type: completed ? 'reward' : 'stamp', date: new Date().toISOString() });
    saveState();
    setNotice(completed ? '10 scans complete — offer this customer a FREE coffee.' : 'Stamp added with the Coffee Ministry sign.');
  }
  const staffId = event.target.closest('[data-toggle-staff]')?.dataset.toggleStaff;
  if (staffId) {
    state.staff = state.staff.map((member) => member.id === staffId ? { ...member, active: !member.active } : member);
    saveState();
    setNotice('Staff access updated.');
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'scan-code') {
    document.getElementById('customer-found').innerHTML = customerFound(event.target.value);
  }
});

render();
