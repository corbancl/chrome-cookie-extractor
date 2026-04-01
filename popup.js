// popup.js - Cookie 提取器主逻辑

let allCookies = [];       // 完整 Cookie 列表
let filteredCookies = [];  // 过滤后列表
let currentUrl = '';       // 当前标签页 URL
let currentDomain = '';    // 当前域名
let scopeAll = false;      // 是否显示所有站点
let selectedCookie = null; // 当前选中的 Cookie

// DOM 元素
const elements = {
  cookieList: document.getElementById('cookieList'),
  cookieCount: document.getElementById('cookieCount'),
  siteDomain: document.getElementById('siteDomain'),
  siteUrl: document.getElementById('siteUrl'),
  searchInput: document.getElementById('searchInput'),
  scopeBtn: document.getElementById('scopeBtn'),
  scopeText: document.getElementById('scopeText'),
  copyAllBtn: document.getElementById('copyAllBtn'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  exportNetscapeBtn: document.getElementById('exportNetscapeBtn'),
  exportHeaderBtn: document.getElementById('exportHeaderBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  loadingState: document.getElementById('loadingState'),
  emptyState: document.getElementById('emptyState'),
  statusMsg: document.getElementById('statusMsg'),
  modalOverlay: document.getElementById('modalOverlay'),
  modalTitle: document.getElementById('modalTitle'),
  modalBody: document.getElementById('modalBody'),
  modalClose: document.getElementById('modalClose'),
  modalCopyBtn: document.getElementById('modalCopyBtn'),
  modalDeleteBtn: document.getElementById('modalDeleteBtn'),
  modalCloseFooterBtn: document.getElementById('modalCloseFooterBtn'),
  toast: document.getElementById('toast'),
};

// ===== 初始化 =====
document.addEventListener('DOMContentLoaded', async () => {
  await loadCurrentTab();
  bindEvents();
});

// 加载当前标签页信息
async function loadCurrentTab() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      currentUrl = tab.url;
      const urlObj = new URL(tab.url);
      currentDomain = urlObj.hostname;
      elements.siteDomain.textContent = currentDomain || '未知域名';
      elements.siteUrl.textContent = tab.url;
    } else {
      elements.siteDomain.textContent = '无法获取页面';
    }
    await fetchCookies();
  } catch (err) {
    showStatus('加载失败: ' + err.message, 'error');
  }
}

// ===== 获取 Cookie =====
async function fetchCookies() {
  showLoading(true);

  const action = scopeAll ? 'getAllCookies' : 'getCookies';
  const payload = { action };
  if (!scopeAll) payload.url = currentUrl;

  chrome.runtime.sendMessage(payload, (res) => {
    showLoading(false);
    if (res && res.success) {
      allCookies = res.cookies;
      applyFilter();
      const timeStr = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      showStatus(`已提取 ${allCookies.length} 个 Cookie · ${timeStr}`);
    } else {
      showStatus('获取 Cookie 失败', 'error');
      showEmptyState('获取 Cookie 失败');
    }
  });
}

// ===== 过滤与渲染 =====
function applyFilter() {
  const keyword = elements.searchInput.value.trim().toLowerCase();
  if (keyword) {
    filteredCookies = allCookies.filter(c =>
      c.name.toLowerCase().includes(keyword) ||
      c.value.toLowerCase().includes(keyword) ||
      c.domain.toLowerCase().includes(keyword)
    );
  } else {
    filteredCookies = [...allCookies];
  }
  renderCookies();
}

function renderCookies() {
  elements.cookieCount.textContent = `${filteredCookies.length} 个`;

  if (filteredCookies.length === 0) {
    elements.cookieList.innerHTML = '';
    elements.cookieList.appendChild(elements.loadingState);
    showLoading(false);
    showEmptyState(
      elements.searchInput.value ? '没有匹配的 Cookie' : '当前页面没有 Cookie'
    );
    return;
  }

  // 重新构建列表
  elements.cookieList.innerHTML = '';
  const fragment = document.createDocumentFragment();

  filteredCookies.forEach((cookie, index) => {
    const item = buildCookieItem(cookie, index);
    fragment.appendChild(item);
  });

  elements.cookieList.appendChild(fragment);
}

function buildCookieItem(cookie, index) {
  const item = document.createElement('div');
  item.className = 'cookie-item';
  item.dataset.index = index;

  // 图标
  const icon = document.createElement('div');
  icon.className = 'cookie-icon';
  icon.textContent = '🍪';

  // 主内容区
  const main = document.createElement('div');
  main.className = 'cookie-main';

  const name = document.createElement('div');
  name.className = 'cookie-name';
  name.textContent = cookie.name || '(无名称)';

  const meta = document.createElement('div');
  meta.className = 'cookie-meta';

  const valPrev = document.createElement('div');
  valPrev.className = 'cookie-value-preview';
  valPrev.textContent = cookie.value || '(空)';
  valPrev.title = cookie.value;

  meta.appendChild(valPrev);
  main.appendChild(name);
  main.appendChild(meta);

  // 徽章
  const badges = document.createElement('div');
  badges.className = 'cookie-badges';

  if (cookie.secure) {
    badges.appendChild(makeBadge('Secure', 'badge-secure'));
  }
  if (cookie.httpOnly) {
    badges.appendChild(makeBadge('HttpOnly', 'badge-httponly'));
  }
  if (!cookie.expirationDate) {
    badges.appendChild(makeBadge('Session', 'badge-session'));
  }
  if (cookie.sameSite && cookie.sameSite !== 'unspecified') {
    badges.appendChild(makeBadge(cookie.sameSite, 'badge-samesite'));
  }

  // 域名标签
  if (scopeAll) {
    const domainTag = document.createElement('div');
    domainTag.className = 'cookie-domain-tag';
    domainTag.textContent = cookie.domain;
    domainTag.title = cookie.domain;
    badges.appendChild(domainTag);
  }

  // 操作按钮
  const actions = document.createElement('div');
  actions.className = 'cookie-actions';

  const copyBtn = makeActionBtn(`
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
    </svg>
  `, '复制值');
  copyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    copyToClipboard(cookie.value, `已复制 ${cookie.name} 的值`);
  });

  const delBtn = makeActionBtn(`
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
      <path d="M10 11v6M14 11v6"/>
      <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
    </svg>
  `, '删除');
  delBtn.classList.add('delete');
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteCookie(cookie);
  });

  actions.appendChild(copyBtn);
  actions.appendChild(delBtn);

  item.appendChild(icon);
  item.appendChild(main);
  item.appendChild(badges);
  item.appendChild(actions);

  // 点击显示详情
  item.addEventListener('click', () => showCookieDetail(cookie));

  return item;
}

function makeBadge(text, cls) {
  const b = document.createElement('span');
  b.className = `badge ${cls}`;
  b.textContent = text;
  return b;
}

function makeActionBtn(svgHtml, title) {
  const btn = document.createElement('button');
  btn.className = 'action-btn';
  btn.title = title;
  btn.innerHTML = svgHtml;
  return btn;
}

// ===== Cookie 详情模态框 =====
function showCookieDetail(cookie) {
  selectedCookie = cookie;
  elements.modalTitle.textContent = `🍪  ${cookie.name}`;

  const expireStr = cookie.expirationDate
    ? new Date(cookie.expirationDate * 1000).toLocaleString('zh-CN')
    : 'Session（关闭浏览器失效）';

  elements.modalBody.innerHTML = `
    <div class="detail-grid">
      <div class="detail-row">
        <div class="detail-label">名称</div>
        <div class="detail-value highlight">${escapeHtml(cookie.name)}</div>
      </div>
      <div class="detail-row">
        <div class="detail-label">值</div>
        <div class="detail-value">${escapeHtml(cookie.value)}</div>
      </div>
      <div class="detail-row">
        <div class="detail-label">域名</div>
        <div class="detail-value">${escapeHtml(cookie.domain)}</div>
      </div>
      <div class="detail-row">
        <div class="detail-label">路径</div>
        <div class="detail-value">${escapeHtml(cookie.path)}</div>
      </div>
      <div class="detail-row">
        <div class="detail-label">过期时间</div>
        <div class="detail-value">${expireStr}</div>
      </div>
      <div class="detail-row">
        <div class="detail-label">Secure</div>
        <div class="detail-value">${cookie.secure ? '✅ 是' : '❌ 否'}</div>
      </div>
      <div class="detail-row">
        <div class="detail-label">HttpOnly</div>
        <div class="detail-value">${cookie.httpOnly ? '✅ 是' : '❌ 否'}</div>
      </div>
      <div class="detail-row">
        <div class="detail-label">SameSite</div>
        <div class="detail-value">${cookie.sameSite || 'unspecified'}</div>
      </div>
    </div>
  `;

  elements.modalOverlay.style.display = 'flex';
}

function closeCookieDetail() {
  elements.modalOverlay.style.display = 'none';
  selectedCookie = null;
}

// ===== 删除 Cookie =====
function deleteCookie(cookie) {
  if (!confirm(`确定要删除 Cookie "${cookie.name}" 吗？`)) return;

  chrome.runtime.sendMessage({ action: 'deleteCookie', cookie }, (res) => {
    if (res && res.success) {
      showToast(`已删除 Cookie: ${cookie.name}`, 'success');
      closeCookieDetail();
      fetchCookies();
    } else {
      showToast('删除失败', 'error');
    }
  });
}

// ===== 复制全部 =====
function copyAll() {
  if (filteredCookies.length === 0) {
    showToast('没有可复制的 Cookie', 'error');
    return;
  }
  const text = filteredCookies
    .map(c => `${c.name}=${c.value}`)
    .join('; ');
  copyToClipboard(text, `已复制 ${filteredCookies.length} 个 Cookie`);
}

// ===== 导出功能 =====
function exportJson() {
  if (filteredCookies.length === 0) { showToast('没有可导出的 Cookie', 'error'); return; }
  const data = filteredCookies.map(c => ({
    name: c.name,
    value: c.value,
    domain: c.domain,
    path: c.path,
    expires: c.expirationDate ? new Date(c.expirationDate * 1000).toISOString() : null,
    secure: c.secure,
    httpOnly: c.httpOnly,
    sameSite: c.sameSite,
  }));
  downloadFile(JSON.stringify(data, null, 2), `cookies_${currentDomain}_${dateStr()}.json`, 'application/json');
  showToast('JSON 文件已下载', 'success');
}

function exportNetscape() {
  if (filteredCookies.length === 0) { showToast('没有可导出的 Cookie', 'error'); return; }
  const lines = [
    '# Netscape HTTP Cookie File',
    '# Generated by Cookie 提取器',
    '',
  ];
  filteredCookies.forEach(c => {
    const domain = c.domain.startsWith('.') ? c.domain : `.${c.domain}`;
    const flag = c.domain.startsWith('.') ? 'TRUE' : 'FALSE';
    const secure = c.secure ? 'TRUE' : 'FALSE';
    const exp = c.expirationDate ? Math.floor(c.expirationDate) : 0;
    lines.push(`${domain}\t${flag}\t${c.path}\t${secure}\t${exp}\t${c.name}\t${c.value}`);
  });
  downloadFile(lines.join('\n'), `cookies_${currentDomain}_${dateStr()}.txt`, 'text/plain');
  showToast('Netscape 文件已下载', 'success');
}

function exportHeader() {
  if (filteredCookies.length === 0) { showToast('没有可导出的 Cookie', 'error'); return; }
  const headerVal = filteredCookies.map(c => `${c.name}=${c.value}`).join('; ');
  const text = `Cookie: ${headerVal}`;
  copyToClipboard(text, 'Header 格式已复制到剪贴板');
}

// ===== 辅助函数 =====
function copyToClipboard(text, successMsg) {
  navigator.clipboard.writeText(text).then(() => {
    showToast(successMsg || '已复制', 'success');
  }).catch(() => {
    // fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(successMsg || '已复制', 'success');
  });
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function dateStr() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}_${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showLoading(show) {
  if (show) {
    elements.cookieList.innerHTML = '';
    const spinner = document.createElement('div');
    spinner.className = 'loading';
    spinner.id = 'loadingState';
    spinner.innerHTML = '<div class="spinner"></div><span>正在提取 Cookie...</span>';
    elements.cookieList.appendChild(spinner);
    elements.emptyState.style.display = 'none';
  }
}

function showEmptyState(msg) {
  elements.cookieList.innerHTML = `
    <div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <p>${msg}</p>
    </div>`;
}

function showStatus(msg, type) {
  elements.statusMsg.textContent = msg;
  elements.statusMsg.style.color = type === 'error' ? 'var(--danger)' : 'var(--text-muted)';
}

let toastTimer = null;
function showToast(msg, type = '') {
  const t = elements.toast;
  t.textContent = msg;
  t.className = `toast show ${type}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.className = 'toast';
  }, 2500);
}

// ===== 事件绑定 =====
function bindEvents() {
  // 搜索
  elements.searchInput.addEventListener('input', applyFilter);

  // 切换范围
  elements.scopeBtn.addEventListener('click', () => {
    scopeAll = !scopeAll;
    elements.scopeText.textContent = scopeAll ? '所有站点' : '当前站点';
    elements.scopeBtn.style.background = scopeAll ? '#e0e7ff' : '';
    fetchCookies();
  });

  // 快捷操作
  elements.copyAllBtn.addEventListener('click', copyAll);
  elements.exportJsonBtn.addEventListener('click', exportJson);
  elements.exportNetscapeBtn.addEventListener('click', exportNetscape);
  elements.exportHeaderBtn.addEventListener('click', exportHeader);

  // 刷新
  elements.refreshBtn.addEventListener('click', fetchCookies);

  // 模态框
  elements.modalClose.addEventListener('click', closeCookieDetail);
  elements.modalCloseFooterBtn.addEventListener('click', closeCookieDetail);
  elements.modalOverlay.addEventListener('click', (e) => {
    if (e.target === elements.modalOverlay) closeCookieDetail();
  });
  elements.modalCopyBtn.addEventListener('click', () => {
    if (selectedCookie) {
      copyToClipboard(selectedCookie.value, `已复制 ${selectedCookie.name} 的值`);
    }
  });
  elements.modalDeleteBtn.addEventListener('click', () => {
    if (selectedCookie) deleteCookie(selectedCookie);
  });
}
