const STAMPS_REQUIRED = 10;
const branches = ['Malvern East', 'Richmond', 'Southbank', 'Carlton'];
const stampSigns = ['☕', '✦', '✓', '★', 'CM'];
const state = {
  role: 'customer',
  user: null,
  customers: [
    {
      id: 'cm-42891',
      name: 'Sam Rivera',
      email: 'sam@example.com',
      phone: '0421 628 759',
      qrToken: 'CM-CUSTOMER-cm-42891',
      rewards: 0,
      stamps: [
        { sign: '☕', branch: 'Malvern East', staff: 'Ava Chen', date: '2026-06-01' },
        { sign: '✦', branch: 'Richmond', staff: 'Noah Patel', date: '2026-06-02' },
        { sign: '☕', branch: 'Malvern East', staff: 'Ava Chen', date: '2026-06-03' },
        { sign: '✓', branch: 'Southbank', staff: 'Mia Jones', date: '2026-06-04' },
        { sign: '★', branch: 'Carlton', staff: 'Leo Smith', date: '2026-06-04' },
        { sign: 'CM', branch: 'Malvern East', staff: 'Ava Chen', date: '2026-06-04' },
      ],
    },
  ],
  staff: [
    { id: 's-101', name: 'Ava Chen', email: 'ava@coffeeministry.local', branch: 'Malvern East', active: true, sign: '☕' },
    { id: 's-102', name: 'Noah Patel', email: 'noah@coffeeministry.local', branch: 'Richmond', active: true, sign: '✦' },
    { id: 's-103', name: 'Mia Jones', email: 'mia@coffeeministry.local', branch: 'Southbank', active: false, sign: '✓' },
  ],
  transactions: [
    { id: 't-1', customer: 'Sam Rivera', branch: 'Malvern East', staff: 'Ava Chen', type: 'stamp', date: '2026-06-01' },
    { id: 't-2', customer: 'Sam Rivera', branch: 'Richmond', staff: 'Noah Patel', type: 'stamp', date: '2026-06-02' },
    { id: 't-3', customer: 'Jess Wong', branch: 'Malvern East', staff: 'Ava Chen', type: 'reward', date: '2026-06-03' },
  ],
};

const view = document.querySelector('#view');
const roleButtons = document.querySelectorAll('[data-role]');
const logoutButton = document.querySelector('#logoutButton');

roleButtons.forEach((button) => {
  button.addEventListener('click', () => {
    state.role = button.dataset.role;
    state.user = null;
    render();
  });
});
logoutButton.addEventListener('click', () => {
  state.user = null;
  render();
});

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' }[character]));
}

function render() {
  roleButtons.forEach((button) => button.classList.toggle('active', button.dataset.role === state.role));
  logoutButton.classList.toggle('hidden', !state.user);

  if (!state.user && state.role === 'customer') renderCustomerAuth();
  if (!state.user && state.role === 'staff') renderStaffAuth();
  if (!state.user && state.role === 'admin') renderAdminLogin();
  if (state.user?.role === 'customer') renderCustomerDashboard();
  if (state.user?.role === 'staff') renderStaffDashboard();
  if (state.user?.role === 'admin') renderAdminDashboard();
}

function renderCustomerAuth(message = '') {
  const demoCustomer = state.customers[0];
  view.innerHTML = `
    <section class="panel two-column">
      <form id="registerCustomerForm">
        <h2>＋ Customer registration</h2>
        <p>Registration is required before a customer can log in and receive a QR loyalty card.</p>
        <label>Name<input name="name" required placeholder="Customer name" /></label>
        <label>Email<input name="email" type="email" required placeholder="name@example.com" /></label>
        <label>Phone<input name="phone" required placeholder="0421 628 759" /></label>
        <button type="submit">Register & open stamp card</button>
      </form>
      <form id="customerLoginForm">
        <h2>◎ Customer login</h2>
        <p>Demo account: <strong>${escapeHtml(demoCustomer.email)}</strong></p>
        <label>Email<input name="email" type="email" required value="${escapeHtml(demoCustomer.email)}" /></label>
        <button type="submit">Login to loyalty card</button>
        ${message ? `<p class="alert error">${escapeHtml(message)}</p>` : ''}
      </form>
    </section>`;
  document.querySelector('#registerCustomerForm').addEventListener('submit', registerCustomer);
  document.querySelector('#customerLoginForm').addEventListener('submit', loginCustomer);
}

function registerCustomer(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const id = `cm-${Math.floor(10000 + Math.random() * 89999)}`;
  state.customers.push({
    id,
    name: form.get('name'),
    email: form.get('email'),
    phone: form.get('phone'),
    qrToken: `CM-CUSTOMER-${id}`,
    stamps: [],
    rewards: 0,
  });
  state.user = { role: 'customer', id };
  render();
}

function loginCustomer(event) {
  event.preventDefault();
  const email = new FormData(event.currentTarget).get('email').toLowerCase();
  const customer = state.customers.find((item) => item.email.toLowerCase() === email);
  if (!customer) {
    renderCustomerAuth('No registered customer found for that email.');
    return;
  }
  state.user = { role: 'customer', id: customer.id };
  render();
}

function renderStaffAuth(message = '') {
  const activeStaff = state.staff.find((member) => member.active);
  view.innerHTML = `
    <section class="panel auth-card">
      <h2>▣ Staff login</h2>
      <p>Only active staff can access QR scanning. Demo active ID: <strong>${escapeHtml(activeStaff.id)}</strong></p>
      <form id="staffLoginForm">
        <label>Staff ID<input name="staffId" required value="${escapeHtml(activeStaff.id)}" /></label>
        <button type="submit">Open scanner</button>
      </form>
      ${message ? `<p class="alert error">${escapeHtml(message)}</p>` : ''}
    </section>`;
  document.querySelector('#staffLoginForm').addEventListener('submit', loginStaff);
}

function loginStaff(event) {
  event.preventDefault();
  const staffId = new FormData(event.currentTarget).get('staffId');
  const member = state.staff.find((item) => item.id === staffId && item.active);
  if (!member) {
    renderStaffAuth('Staff login inactive or not found.');
    return;
  }
  state.user = { role: 'staff', id: member.id };
  render();
}

function renderAdminLogin() {
  view.innerHTML = `
    <section class="panel auth-card">
      <h2>▤ Admin portal</h2>
      <p>Demo admin access for branch reporting and staff management.</p>
      <button type="button" id="adminLoginButton">Login as admin</button>
    </section>`;
  document.querySelector('#adminLoginButton').addEventListener('click', () => {
    state.user = { role: 'admin', id: 'admin' };
    render();
  });
}

function renderCustomerDashboard() {
  const customer = state.customers.find((item) => item.id === state.user.id);
  const totalStamps = customer.stamps.length;
  const filled = totalStamps % STAMPS_REQUIRED || (totalStamps ? STAMPS_REQUIRED : 0);
  const currentCycle = filled === STAMPS_REQUIRED ? customer.stamps.slice(-STAMPS_REQUIRED) : customer.stamps.slice(-filled);
  const remaining = STAMPS_REQUIRED - filled;
  view.innerHTML = `
    <section class="dashboard-grid">
      <div class="panel loyalty-card">
        <div class="card-header"><span>Coffee Ministry</span><span>✓</span></div>
        <h2>${escapeHtml(customer.name)}'s stamp card</h2>
        <div class="stamp-grid">
          ${Array.from({ length: STAMPS_REQUIRED }, (_, index) => {
            const stamp = currentCycle[index];
            return `<div class="stamp ${stamp ? 'filled' : ''}" title="${stamp ? escapeHtml(`${stamp.branch} by ${stamp.staff}`) : 'Empty stamp'}">${escapeHtml(stamp?.sign || index + 1)}</div>`;
          }).join('')}
        </div>
        <p class="reward-copy">${remaining === 0 ? 'Free coffee unlocked. Show staff to redeem.' : `${remaining} stamps until your next free coffee.`}</p>
        <p>Rewards earned: <strong>${customer.rewards}</strong></p>
      </div>
      <div class="panel qr-panel">
        <h2>▦ Unique customer QR</h2>
        ${renderCssQr(customer.qrToken)}
        <code>${escapeHtml(customer.qrToken)}</code>
        <p>Staff scan this code to add a signed, branch-specific stamp.</p>
      </div>
    </section>`;
}

function renderStaffDashboard(result = null) {
  const member = state.staff.find((item) => item.id === state.user.id);
  const sampleQr = state.customers[0]?.qrToken || '';
  view.innerHTML = `
    <section class="panel scanner-panel">
      <div class="scanner-heading">
        <div>
          <p class="eyebrow">${escapeHtml(member.branch)} branch</p>
          <h2>⌗ Staff scanner</h2>
          <p>Logged in as ${escapeHtml(member.name)}. Every scan applies your authorised sign: <strong>${escapeHtml(member.sign)}</strong></p>
        </div>
        <div class="staff-sign">${escapeHtml(member.sign)}</div>
      </div>
      <div class="camera-box">
        <video id="cameraPreview" class="hidden" playsinline muted></video>
        <button type="button" class="secondary" id="cameraScanButton">Use camera scanner</button>
      </div>
      <form id="scannerForm">
        <label>Customer QR token<input name="qrToken" value="${escapeHtml(sampleQr)}" /></label>
        <button type="submit">Scan and stamp card</button>
      </form>
      ${result ? `<p class="alert ${result.ok ? 'success' : 'error'}">${escapeHtml(result.message)}</p>` : ''}
    </section>`;
  document.querySelector('#scannerForm').addEventListener('submit', (event) => scanCustomer(event, member));
  document.querySelector('#cameraScanButton').addEventListener('click', startCameraScanner);
}

async function startCameraScanner() {
  const video = document.querySelector('#cameraPreview');
  const tokenInput = document.querySelector('[name=\"qrToken\"]');
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
    renderStaffDashboard({ ok: false, message: 'Camera QR scanning is not available in this browser. Enter the QR token manually.' });
    return;
  }
  try {
    video.classList.remove('hidden');
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    video.srcObject = stream;
    await video.play();
    const detector = new BarcodeDetector({ formats: ['qr_code'] });
    const scanFrame = async () => {
      const codes = await detector.detect(video);
      if (codes.length) {
        tokenInput.value = codes[0].rawValue;
        stream.getTracks().forEach((track) => track.stop());
        video.classList.add('hidden');
        return;
      }
      requestAnimationFrame(scanFrame);
    };
    scanFrame();
  } catch {
    video.classList.add('hidden');
    renderStaffDashboard({ ok: false, message: 'Unable to start the camera scanner. Enter the QR token manually.' });
  }
}

function scanCustomer(event, member) {
  event.preventDefault();
  const qrToken = new FormData(event.currentTarget).get('qrToken').trim();
  const customer = state.customers.find((item) => item.qrToken === qrToken);
  if (!customer) {
    renderStaffDashboard({ ok: false, message: 'QR code was not recognised. Ask customer to open their app QR.' });
    return;
  }
  const progress = customer.stamps.length % STAMPS_REQUIRED;
  const completed = progress + 1 === STAMPS_REQUIRED;
  const stamp = { sign: member.sign, branch: member.branch, staff: member.name, date: new Date().toISOString().slice(0, 10) };
  customer.stamps.push(stamp);
  if (completed) customer.rewards += 1;
  state.transactions.unshift({ id: `t-${Date.now()}`, customer: customer.name, branch: member.branch, staff: member.name, type: completed ? 'reward' : 'stamp', date: stamp.date });
  renderStaffDashboard({
    ok: true,
    message: completed ? `${customer.name} has 10 stamps. Offer one free coffee and start a new card.` : `${customer.name} stamped successfully. ${STAMPS_REQUIRED - progress - 1} stamps to free coffee.`,
  });
}

function renderAdminDashboard() {
  view.innerHTML = `
    <section class="admin-layout">
      <div class="panel">
        <h2>☷ Register staff login</h2>
        <form id="addStaffForm">
          <label>Name<input name="name" required placeholder="Staff name" /></label>
          <label>Email<input name="email" type="email" required placeholder="staff@coffeeministry.local" /></label>
          <label>Branch<select name="branch">${branches.map((branch) => `<option>${escapeHtml(branch)}</option>`).join('')}</select></label>
          <label>Stamp sign<select name="sign">${stampSigns.map((sign) => `<option>${escapeHtml(sign)}</option>`).join('')}</select></label>
          <button type="submit">Create staff login</button>
        </form>
      </div>
      <div class="panel">
        <h2>▣ Staff access</h2>
        <div class="staff-list">
          ${state.staff.map((member) => `
            <article>
              <div><strong>${escapeHtml(member.name)}</strong><span>${escapeHtml(member.id)} · ${escapeHtml(member.branch)} · ${escapeHtml(member.sign)}</span></div>
              <button type="button" class="${member.active ? 'danger' : 'secondary'}" data-toggle-staff="${escapeHtml(member.id)}">${member.active ? '⊗ Revoke' : '✓ Restore'}</button>
            </article>`).join('')}
        </div>
      </div>
      <div class="panel report-panel">
        <h2>⌂ Reports per shop</h2>
        <label>Filter branch<select id="reportBranch"><option>All branches</option>${branches.map((branch) => `<option>${escapeHtml(branch)}</option>`).join('')}</select></label>
        <div id="reportContent"></div>
      </div>
    </section>`;
  document.querySelector('#addStaffForm').addEventListener('submit', addStaff);
  document.querySelectorAll('[data-toggle-staff]').forEach((button) => button.addEventListener('click', () => toggleStaff(button.dataset.toggleStaff)));
  document.querySelector('#reportBranch').addEventListener('change', renderReportContent);
  renderReportContent();
}

function addStaff(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  state.staff.push({
    id: `s-${Math.floor(200 + Math.random() * 700)}`,
    name: form.get('name'),
    email: form.get('email'),
    branch: form.get('branch'),
    sign: form.get('sign'),
    active: true,
  });
  renderAdminDashboard();
}

function toggleStaff(staffId) {
  const member = state.staff.find((item) => item.id === staffId);
  member.active = !member.active;
  renderAdminDashboard();
}

function renderReportContent() {
  const selectedBranch = document.querySelector('#reportBranch').value;
  const reportRows = selectedBranch === 'All branches' ? state.transactions : state.transactions.filter((item) => item.branch === selectedBranch);
  const totals = branches.map((branch) => ({
    branch,
    stamps: state.transactions.filter((item) => item.branch === branch && item.type === 'stamp').length,
    rewards: state.transactions.filter((item) => item.branch === branch && item.type === 'reward').length,
  }));
  document.querySelector('#reportContent').innerHTML = `
    <div class="branch-cards">
      ${totals.map((item) => `<div><strong>${escapeHtml(item.branch)}</strong><span>${item.stamps} stamps</span><span>${item.rewards} free coffees</span></div>`).join('')}
    </div>
    <table>
      <thead><tr><th>Date</th><th>Branch</th><th>Customer</th><th>Staff</th><th>Type</th></tr></thead>
      <tbody>${reportRows.map((row) => `<tr><td>${escapeHtml(row.date)}</td><td>${escapeHtml(row.branch)}</td><td>${escapeHtml(row.customer)}</td><td>${escapeHtml(row.staff)}</td><td>${escapeHtml(row.type)}</td></tr>`).join('')}</tbody>
    </table>`;
}

function renderCssQr(value) {
  const bits = Array.from({ length: 121 }, (_, index) => {
    const code = value.charCodeAt(index % value.length);
    return (code + index * 7) % 3 !== 0;
  });
  [0, 1, 2, 11, 22, 99, 110, 120].forEach((index) => { bits[index] = true; });
  return `<div class="css-qr" aria-label="QR code for ${escapeHtml(value)}">${bits.map((bit) => `<span class="${bit ? 'dark' : ''}"></span>`).join('')}</div>`;
}

render();
