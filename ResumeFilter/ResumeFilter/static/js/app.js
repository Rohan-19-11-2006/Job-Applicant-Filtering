/* ── State ───────────────────────────────────────────── */
let files = [];

/* ── DOM refs ────────────────────────────────────────── */
const dropZone   = document.getElementById('dropZone');
const pdfInput   = document.getElementById('pdfInput');
const fileList   = document.getElementById('fileList');
const clearBtn   = document.getElementById('clearBtn');
const filterBtn  = document.getElementById('filterBtn');
const skillInput = document.getElementById('skillInput');
const expInput   = document.getElementById('expInput');

const emptyState   = document.getElementById('emptyState');
const loadingState = document.getElementById('loadingState');
const resultsState = document.getElementById('resultsState');

/* ── File helpers ────────────────────────────────────── */
function fmtSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function fileIcon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none"
    viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round"
      d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
    <polyline points="14 2 14 8 20 8"/>
  </svg>`;
}

function renderFileList() {
  if (files.length === 0) {
    fileList.classList.add('hidden');
    clearBtn.style.display = 'none';
    return;
  }

  fileList.classList.remove('hidden');
  clearBtn.style.display = '';

  fileList.innerHTML = `
    <p class="file-count">${files.length} resume${files.length > 1 ? 's' : ''} uploaded</p>
    ${files.map(f => `
      <div class="file-item">
        ${fileIcon()}
        <span class="name">${escHtml(f.name)}</span>
        <span class="size">${fmtSize(f.size)}</span>
      </div>
    `).join('')}
  `;
}

function addFiles(newFiles) {
  const pdfs = Array.from(newFiles).filter(f => f.type === 'application/pdf');
  if (!pdfs.length) return;
  files = [...files, ...pdfs];
  renderFileList();
  updateFilterBtn();
}

function clearAll() {
  files = [];
  pdfInput.value = '';
  renderFileList();
  updateFilterBtn();
  showEmpty();
}

function updateFilterBtn() {
  filterBtn.disabled = files.length === 0 || skillInput.value.trim() === '';
}

/* ── Drag & Drop ─────────────────────────────────────── */
dropZone.addEventListener('click', () => pdfInput.click());

dropZone.addEventListener('dragover', e => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));

dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  addFiles(e.dataTransfer.files);
});

pdfInput.addEventListener('change', e => addFiles(e.target.files));

/* ── Input listeners ─────────────────────────────────── */
skillInput.addEventListener('input', updateFilterBtn);

/* ── Results helpers ─────────────────────────────────── */
function showEmpty()   { emptyState.classList.remove('hidden'); loadingState.classList.add('hidden'); resultsState.classList.add('hidden'); }
function showLoading() { emptyState.classList.add('hidden');    loadingState.classList.remove('hidden'); resultsState.classList.add('hidden'); }
function showResults() { emptyState.classList.add('hidden');    loadingState.classList.add('hidden'); resultsState.classList.remove('hidden'); }

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function checkIcon(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none"
    viewBox="0 0 24 24" stroke="${color}" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/>
  </svg>`;
}

function xIcon(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none"
    viewBox="0 0 24 24" stroke="${color}" stroke-width="2">
    <circle cx="12" cy="12" r="10"/>
    <line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
  </svg>`;
}

function renderResults(data) {
  const { selected, rejected, total, skill, minExperience } = data;

  let html = `
    <div class="summary-bar">
      <div class="stat-chip">Total processed: <strong>${total}</strong></div>
      <div class="stat-chip">Skill: <strong>${escHtml(skill)}</strong></div>
      <div class="stat-chip">Min exp: <strong>${minExperience} yr${minExperience !== 1 ? 's' : ''}</strong></div>
    </div>
  `;

  /* Selected */
  html += `
    <div class="result-section">
      <div class="result-section-title">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none"
          viewBox="0 0 24 24" stroke="#d97706" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M5 3l3.5 7h7L19 3M12 17l-3 4h6l-3-4zm0-3a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/>
        </svg>
        Selected Candidates
        <span class="badge-count">${selected.length}</span>
      </div>
  `;

  if (selected.length === 0) {
    html += `<div class="no-match">No candidates match your criteria</div>`;
  } else {
    html += `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Resume</th>
              <th class="center">Skill Match</th>
              <th class="center">Experience</th>
              <th class="center">Score</th>
            </tr>
          </thead>
          <tbody>
            ${selected.map((c, i) => `
              <tr>
                <td>${i + 1}</td>
                <td><strong>${escHtml(c.fileName)}</strong></td>
                <td class="center">${checkIcon('#16a34a')}</td>
                <td class="center">${c.experience} yr${c.experience !== 1 ? 's' : ''}</td>
                <td class="center"><span class="score-bubble">${c.score}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  html += `</div>`;

  /* Rejected */
  if (rejected.length > 0) {
    html += `
      <div class="result-section">
        <div class="result-section-title" style="color:var(--muted); font-size:.88rem; font-weight:500;">
          Not Selected
          <span class="badge-count" style="background:#fee2e2;color:var(--danger);">${rejected.length}</span>
        </div>
        <div class="rejected-list">
          ${rejected.map(c => `
            <div class="rejected-item">
              ${xIcon('#dc2626')}
              <span class="rname">${escHtml(c.fileName)}</span>
              <span class="rreason">${escHtml(c.rejectReason)}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  resultsState.innerHTML = html;
  showResults();
}

/* ── Filter action ───────────────────────────────────── */
async function runFilter() {
  if (filterBtn.disabled) return;

  showLoading();
  filterBtn.disabled = true;

  const formData = new FormData();
  formData.append('skill', skillInput.value.trim());
  formData.append('minExperience', expInput.value || '0');
  files.forEach(f => formData.append('resumes', f));

  try {
    const resp = await fetch('/filter', { method: 'POST', body: formData });
    const data = await resp.json();

    if (data.error) {
      alert(data.error);
      showEmpty();
    } else {
      renderResults(data);
    }
  } catch (err) {
    alert('Something went wrong. Make sure the Flask server is running.');
    showEmpty();
  } finally {
    filterBtn.disabled = files.length === 0 || skillInput.value.trim() === '';
  }
}
