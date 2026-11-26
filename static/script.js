/* ===================================================
   CAMPUS LOST & FOUND PORTAL — JAVASCRIPT
   =================================================== */

// ─── DATA STORE ─────────────────────────────────────
let items = [];
let currentTab = 'all';
let currentView = 'grid';
let fabOpen = false;
let isSubmitting = false;

// Backend API URL
const API_URL = '/api/items';
// Safely read JSON response from backend
async function getJsonResponse(response) {
  const text = await response.text();

  try {
    return text ? JSON.parse(text) : {};
  } catch (error) {
    console.error('Backend returned invalid JSON:', text);
    throw new Error('Backend se valid JSON response nahi mila. Flask terminal check karo.');
  }
}
// Fetch items from Python backend
async function loadItems() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error('Failed to load items');
    }

    const data = await getJsonResponse(response);

if (!Array.isArray(data)) {
  throw new Error('Backend se items ki list nahi mili.');
}

    items = data.map(item => ({
      ...item,
      type: item.status === 'resolved' ? 'resolved' : item.type,
      timestamp: item.date
    }));

    console.log('Items loaded from database:', items);

  } catch (error) {
    console.error('Error loading items:', error);
    showToast('Unable to load items from database!');
  }
}

// ─── CATEGORY ICONS ─────────────────────────────────
const categoryIcons = {
  'Electronics':  'fa-mobile-alt',
  'Stationery':   'fa-pen',
  'ID / Cards':   'fa-id-card',
  'Clothing':     'fa-tshirt',
  'Bags':         'fa-backpack',
  'Keys':         'fa-key',
  'Books':        'fa-book',
  'Accessories':  'fa-glasses',
  'Other':        'fa-box'
};

// ─── SAMPLE DATA ─────────────────────────────────────
function getSampleData() {
  return [
    {
      id: 1,
      type: 'lost',
      name: 'Apple AirPods (White)',
      category: 'Electronics',
      location: 'Library',
      date: '2024-10-14',
      description: 'White Apple AirPods in a clear case. Lost near the reading section on the 2nd floor.',
      reporter: 'Arjun Sharma',
      contact: '9876543210',
      email: 'arjun@campus.edu',
      timestamp: new Date('2024-10-14').toISOString()
    },
    {
      id: 2,
      type: 'found',
      name: 'College ID Card',
      category: 'ID / Cards',
      location: 'Cafeteria',
      date: '2024-10-15',
      description: 'Found a college ID card. Name on card: Priya Singh, Roll No: 22CS045.',
      reporter: 'Rahul Mehta',
      contact: '9123456789',
      email: 'rahul@campus.edu',
      timestamp: new Date('2024-10-15').toISOString()
    },
    {
      id: 3,
      type: 'lost',
      name: 'Black Backpack',
      category: 'Bags',
      location: 'Sports Ground',
      date: '2024-10-13',
      description: 'Medium-sized black Nike backpack with a red zipper. Contains notebooks and a water bottle.',
      reporter: 'Sneha Patel',
      contact: '9988776655',
      email: '',
      timestamp: new Date('2024-10-13').toISOString()
    },
    {
      id: 4,
      type: 'found',
      name: 'Bunch of Keys',
      category: 'Keys',
      location: 'Parking',
      date: '2024-10-16',
      description: 'Found a bunch of 4 keys with a Mahindra car key fob and a blue keychain in the parking area.',
      reporter: 'Vivek Kumar',
      contact: '8877665544',
      email: 'vivek@campus.edu',
      timestamp: new Date('2024-10-16').toISOString()
    },
    {
      id: 5,
      type: 'resolved',
      name: 'Scientific Calculator',
      category: 'Electronics',
      location: 'Lab',
      date: '2024-10-10',
      description: 'Casio FX-991EX scientific calculator. Owner sticker with name on back.',
      reporter: 'Ananya Roy',
      contact: '7766554433',
      email: 'ananya@campus.edu',
      timestamp: new Date('2024-10-10').toISOString()
    },
    {
      id: 6,
      type: 'found',
      name: 'Blue Fountain Pen',
      category: 'Stationery',
      location: 'Classroom',
      date: '2024-10-17',
      description: 'Found a blue Parker fountain pen in classroom 204. Has initials "R.K." engraved on it.',
      reporter: 'Mohan Das',
      contact: '9654321870',
      email: '',
      timestamp: new Date('2024-10-17').toISOString()
    }
  ];
}

// ─── SAVE TO LOCALSTORAGE ─────────────────────────────
function saveItems() {
  localStorage.setItem('lf_items', JSON.stringify(items));
}

// ─── UPDATE STATS ─────────────────────────────────────
function updateStats() {
  const lost     = items.filter(i => i.type === 'lost').length;
  const found    = items.filter(i => i.type === 'found').length;
  const resolved = items.filter(i => i.type === 'resolved').length;
  const total    = items.length;
  const rate     = total ? Math.round((resolved / total) * 100) : 0;

  // Hero stats — animated counter
  animateCount('totalItems',    total);
  animateCount('resolvedItems', resolved);
  animateCount('lostCount',     lost);
  animateCount('foundCount',    found);

  // About sidebar stats
  setText('statTotal',    total);
  setText('statLost',     lost);
  setText('statFound',    found);
  setText('statResolved', resolved);
  setText('statRate',     rate + '%');
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.ceil(target / 30);
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 40);
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

// ─── RENDER ITEMS ─────────────────────────────────────

function renderItems(data) {
  const grid = document.getElementById('itemsGrid');
  const noResults = document.getElementById('noResults');

  grid.innerHTML = '';

  if (!data.length) {
    noResults.classList.remove('hidden');
    return;
  }

  noResults.classList.add('hidden');

  // Sort: newest items first
  const sorted = [...data].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );

  sorted.forEach(item => {
    const icon = categoryIcons[item.category] || 'fa-box';

    const card = document.createElement('div');
    card.className = `item-card status-${item.type}`;

    card.innerHTML = `
      <div class="card-status-bar"></div>

      <div class="card-body">

        <div class="card-top">
          <div class="card-icon">
            <i class="fas ${icon}"></i>
          </div>

          <span class="status-badge badge-${item.type}">
            ${item.type}
          </span>
        </div>

        ${item.image ? `
          <img
            src="/uploads/${encodeURIComponent(item.image)}"
            alt="${escapeHtml(item.name)}"
            class="item-card-image"
            loading="lazy"
          >
        ` : ''}

        <h3 class="card-title">
          ${escapeHtml(item.name)}
        </h3>

        <p class="card-desc">
          ${escapeHtml(item.description)}
        </p>

        <div class="card-meta">

          <div class="meta-item">
            <i class="fas fa-list-alt"></i>
            ${escapeHtml(item.category)}
          </div>

          <div class="meta-item">
            <i class="fas fa-map-marker-alt"></i>
            ${escapeHtml(item.location)}
          </div>

          <div class="meta-item">
            <i class="fas fa-calendar"></i>
            ${formatDate(item.date)}
          </div>

          <div class="meta-item">
            <i class="fas fa-user"></i>
            ${escapeHtml(item.reporter)}
          </div>

        </div>

        <div class="card-footer">

          <button class="btn-view"
            onclick="viewDetail(${item.id})">
            <i class="fas fa-eye"></i> View
          </button>

          ${item.type !== 'resolved' ? `
            <button class="btn-resolve"
              onclick="resolveItem(${item.id}, event)">
              <i class="fas fa-check"></i> Resolve
            </button>
          ` : ''}

          <button class="btn-delete"
            onclick="deleteItem(${item.id}, event)">
            <i class="fas fa-trash"></i>
          </button>

        </div>

      </div>
    `;

    grid.appendChild(card);
  });
}


// ─── FILTER ITEMS ─────────────────────────────────────
function filterItems() {
  const search   = document.getElementById('searchInput').value.toLowerCase().trim();
  const category = document.getElementById('filterCategory').value;
  const status   = document.getElementById('filterStatus').value;
  const location = document.getElementById('filterLocation').value;

  let data = items.filter(item => {
    const matchTab      = currentTab === 'all' || item.type === currentTab;
    const matchSearch   = !search ||
      item.name.toLowerCase().includes(search) ||
      item.description.toLowerCase().includes(search) ||
      item.category.toLowerCase().includes(search) ||
      item.location.toLowerCase().includes(search) ||
      item.reporter.toLowerCase().includes(search);
    const matchCategory = !category || item.category === category;
    const matchStatus   = !status   || item.type === status;
    const matchLocation = !location || item.location === location;
    return matchTab && matchSearch && matchCategory && matchStatus && matchLocation;
  });

  renderItems(data);
}

// ─── CLEAR SEARCH ─────────────────────────────────────
function clearSearch() {
  document.getElementById('searchInput').value = '';
  filterItems();
}

// ─── TAB SWITCH ───────────────────────────────────────
function switchTab(tab, btn) {
  currentTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  filterItems();
}

// ─── VIEW TOGGLE ──────────────────────────────────────
function setView(view) {
  currentView = view;
  const grid = document.getElementById('itemsGrid');
  const gridBtn = document.getElementById('gridBtn');
  const listBtn = document.getElementById('listBtn');

  if (view === 'list') {
    grid.classList.add('list-view');
    listBtn.classList.add('active');
    gridBtn.classList.remove('active');
  } else {
    grid.classList.remove('list-view');
    gridBtn.classList.add('active');
    listBtn.classList.remove('active');
  }
  filterItems();
}

// ─── VIEW DETAIL ──────────────────────────────────────
function viewDetail(id) {
  const item = items.find(i => i.id === id);
  if (!item) return;

  const icon = categoryIcons[item.category] || 'fa-box';
  const header = document.getElementById('detailHeader');
  header.className = `modal-header ${item.type === 'lost' ? 'lost' : item.type === 'found' ? 'found' : 'warning'}-header`;

  const statusColors = { lost: '#ef4444', found: '#22c55e', resolved: '#f59e0b' };
  document.getElementById('detailTitle').innerHTML = `
    <i class="fas fa-info-circle" style="color:${statusColors[item.type]}"></i>
    ${escapeHtml(item.name)}
  `;

  document.getElementById('detailBody').innerHTML = `
    <div style="display:flex; align-items:center; gap:1rem; margin-bottom:1rem;">
      <div class="card-icon" style="width:56px;height:56px;font-size:1.6rem;">
        <i class="fas ${icon}"></i>
      </div>
      <div>
        <span class="status-badge badge-${item.type}" style="font-size:.8rem;">${item.type.toUpperCase()}</span>
        <p style="font-size:.85rem;color:var(--gray-500);margin-top:.25rem;">Reported on ${formatDate(item.date)}</p>
      </div>
    </div>

    <div class="detail-desc">
      <label>Description</label>
      <p>${escapeHtml(item.description)}</p>
    </div>

    <div class="detail-grid">
      <div class="detail-item">
        <label>Category</label>
        <p><i class="fas ${icon}" style="color:var(--primary);margin-right:.3rem;"></i>${escapeHtml(item.category)}</p>
      </div>
      <div class="detail-item">
        <label>${item.type === 'lost' ? 'Last Seen Location' : 'Found Location'}</label>
        <p><i class="fas fa-map-marker-alt" style="color:var(--danger);margin-right:.3rem;"></i>${escapeHtml(item.location)}</p>
      </div>
      <div class="detail-item">
        <label>Date</label>
        <p><i class="fas fa-calendar" style="color:var(--primary);margin-right:.3rem;"></i>${formatDate(item.date)}</p>
      </div>
      <div class="detail-item">
        <label>Status</label>
        <p><span class="status-badge badge-${item.type}">${item.type}</span></p>
      </div>
    </div>

    <div class="contact-box">
      <h4><i class="fas fa-phone-alt"></i> Contact Information</h4>
      <p><i class="fas fa-user"></i> <strong>${escapeHtml(item.reporter)}</strong></p>
      <p><i class="fas fa-phone"></i> ${escapeHtml(item.contact)}</p>
      ${item.email ? `<p><i class="fas fa-envelope"></i> ${escapeHtml(item.email)}</p>` : ''}
    </div>

    <div style="display:flex; gap:.75rem; margin-top:1.5rem; padding-top:1rem; border-top:1px solid var(--gray-100);">
      ${item.type !== 'resolved' ? `<button class="btn-primary" onclick="resolveItem(${item.id}); closeModal('detailModal');" style="flex:1;justify-content:center;"><i class="fas fa-check-circle"></i> Mark as Resolved</button>` : ''}
      <button class="btn-outline" onclick="deleteItem(${item.id}); closeModal('detailModal');" style="flex:1;justify-content:center; border-color:var(--danger);color:var(--danger);">
        <i class="fas fa-trash"></i> Delete Item
      </button>
    </div>
  `;

  openModal('detailModal');
}

// ─── RESOLVE ITEM ─────────────────────────────────────
// RESOLVE ITEM
async function resolveItem(id, event) {
  if (event) event.stopPropagation();

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        status: 'resolved'
      })
    });

    const result = await getJsonResponse(response);

    if (!response.ok) {
      throw new Error(result.error || 'Unable to update status');
    }

    await loadItems();

    updateStats();
    filterItems();

    showToast('Item marked as resolved!');

  } catch (error) {
    console.error(error);
    showToast('Error updating item status!');
  }
}

// ─── DELETE ITEM ──────────────────────────────────────
// DELETE ITEM
async function deleteItem(id, event) {
  if (event) event.stopPropagation();

  if (!confirm('Are you sure you want to delete this item?')) {
    return;
  }

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE'
    });

    const result = await getJsonResponse(response);

    if (!response.ok) {
      throw new Error(result.error || 'Unable to delete item');
    }

    await loadItems();

    updateStats();
    filterItems();

    showToast('Item deleted successfully!');

  } catch (error) {
    console.error(error);
    showToast('Error deleting item!');
  }
}

// ─── SUBMIT LOST FORM ────────────────────────────────
// SUBMIT LOST FORM


async function submitLostForm(e) {
  e.preventDefault();

  if (isSubmitting) return;
  isSubmitting = true;

  const submitBtn = document.getElementById('lostSubmitBtn');
  submitBtn.disabled = true;
  submitBtn.innerHTML = 'Submitting...';

  // FormData banaya hai taaki text + image dono backend par ja sakein
  const formData = new FormData();

  formData.append('type', 'lost');
  formData.append('name', document.getElementById('l-name').value.trim());
  formData.append('category', document.getElementById('l-category').value);
  formData.append('location', document.getElementById('l-location').value);
  formData.append('date', document.getElementById('l-date').value);
  formData.append('description', document.getElementById('l-description').value.trim());
  formData.append('reporter', document.getElementById('l-reporter').value.trim());
  formData.append('contact', document.getElementById('l-contact').value.trim());
  formData.append('email', document.getElementById('l-email').value.trim());

  // Selected image
  const imageFile = document.getElementById('l-image').files[0];

if (imageFile) {
  if (imageFile.size > 5 * 1024 * 1024) {
    showToast('Image size 5 MB se kam honi chahiye!');
    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Report';
    return;
  }

  formData.append('image', imageFile);
}

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: formData
    });

    const result = await getJsonResponse(response);

    if (!response.ok) {
      throw new Error(result.error || 'Unable to save item');
    }

    await loadItems();

    updateStats();
    filterItems();

    document.getElementById('lostForm').reset();
    closeModal('reportModal');

    showToast('Lost item reported successfully!');
    scrollToBrowse();

  } catch (error) {
    console.error(error);
    showToast(error.message || 'Error saving lost item!');
  } finally {
    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Report';
  }
}


// ─── SUBMIT FOUND FORM ────────────────────────────────
// SUBMIT FOUND FORM


async function submitFoundForm(e) {
  e.preventDefault();

  if (isSubmitting) return;
  isSubmitting = true;

  const submitBtn = document.getElementById('foundSubmitBtn');
  submitBtn.disabled = true;
  submitBtn.innerHTML = 'Submitting...';

  const formData = new FormData();

  formData.append('type', 'found');
  formData.append('name', document.getElementById('f-name').value.trim());
  formData.append('category', document.getElementById('f-category').value);
  formData.append('location', document.getElementById('f-location').value);
  formData.append('date', document.getElementById('f-date').value);
  formData.append('description', document.getElementById('f-description').value.trim());
  formData.append('reporter', document.getElementById('f-reporter').value.trim());
  formData.append('contact', document.getElementById('f-contact').value.trim());
  formData.append('email', document.getElementById('f-email').value.trim());

  const imageFile = document.getElementById('f-image').files[0];

  if (imageFile) {
    if (imageFile.size > 5 * 1024 * 1024) {
      showToast('Image size 5 MB se kam honi chahiye!');
      isSubmitting = false;
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Report';
      return;
    }
    formData.append('image', imageFile);
  }

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      body: formData
    });

    const result = await getJsonResponse(response);

    if (!response.ok) {
      throw new Error(result.error || 'Unable to save item');
    }

    await loadItems();

    updateStats();
    filterItems();

    document.getElementById('foundForm').reset();
    closeModal('foundModal');

    showToast('Found item reported successfully!');
    scrollToBrowse();

  } catch (error) {
    console.error(error);
    showToast(error.message || 'Error saving found item!');
  } finally {
    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Report';
  }
}


// ─── MODAL HELPERS ────────────────────────────────────
function openModal(id) {
  document.getElementById(id).classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.remove('active');
  document.body.style.overflow = '';
}
// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', function(e) {
    if (e.target === this) closeModal(this.id);
  });
});
// Close modal on Escape key
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.active').forEach(m => closeModal(m.id));
  }
});

// ─── TOAST ────────────────────────────────────────────
function showToast(msg) {
  const toast = document.getElementById('toast');
  document.getElementById('toastMsg').textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}

// ─── FAB ──────────────────────────────────────────────
function toggleFab() {
  fabOpen = !fabOpen;
  document.getElementById('fabOptions').classList.toggle('open', fabOpen);
  document.getElementById('fabIcon').className = fabOpen ? 'fas fa-times' : 'fas fa-plus';
}
// Close fab when clicking outside
document.addEventListener('click', function(e) {
  const fabContainer = document.querySelector('.fab-container');
  if (fabOpen && !fabContainer.contains(e.target)) {
    fabOpen = false;
    document.getElementById('fabOptions').classList.remove('open');
    document.getElementById('fabIcon').className = 'fas fa-plus';
  }
});

// ─── NAVBAR ───────────────────────────────────────────
function toggleNav() {
  document.querySelector('.nav-links').classList.toggle('open');
}
// Close nav when link clicked
document.querySelectorAll('.nav-links a').forEach(a => {
  a.addEventListener('click', () => {
    document.querySelector('.nav-links').classList.remove('open');
  });
});
// Active nav link on scroll
window.addEventListener('scroll', () => {
  const sections = document.querySelectorAll('section[id]');
  const links = document.querySelectorAll('.nav-links a');
  let current = '';
  sections.forEach(s => {
    if (window.scrollY >= s.offsetTop - 100) current = s.id;
  });
  links.forEach(a => {
    a.classList.remove('active');
    if (a.getAttribute('href') === '#' + current) a.classList.add('active');
  });
});

// ─── HELPERS ──────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function scrollToBrowse() {
  document.getElementById('browse-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Set today as default date in forms
function setDefaultDates() {
  const today = new Date().toISOString().split('T')[0];
  const lDate = document.getElementById('l-date');
  const fDate = document.getElementById('f-date');
  if (lDate) lDate.value = today;
  if (fDate) fDate.value = today;
}

// ─── INIT ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async function() {
  setDefaultDates();

  await loadItems();

  updateStats();
  filterItems();
});
