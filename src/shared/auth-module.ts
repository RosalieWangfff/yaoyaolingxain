/**
 * 前端认证模块 — 登录/注册弹窗 + 跨页面共享状态
 * 
 * 使用方式：
 *   import { initAuth, getAuthState, onAuthChange } from './shared/auth-module';
 *   initAuth(); // 在页面初始化时调用
 */

// ========== 类型 ==========

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface AuthState {
  isLoggedIn: boolean;
  user: AuthUser | null;
  token: string | null;
}

type AuthChangeListener = (state: AuthState) => void;

// ========== 状态管理 ==========

const STORAGE_KEY = 'yyx_auth';

let currentState: AuthState = {
  isLoggedIn: false,
  user: null,
  token: null,
};

const listeners: AuthChangeListener[] = [];

function notifyListeners(): void {
  for (const fn of listeners) {
    fn({ ...currentState });
  }
}

export function getAuthState(): AuthState {
  return { ...currentState };
}

export function onAuthChange(fn: AuthChangeListener): void {
  listeners.push(fn);
}

// 持久化到 localStorage
function saveAuthState(state: AuthState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // localStorage 可能不可用
  }
}

// 从 localStorage 恢复
function loadAuthState(): AuthState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AuthState;
      if (parsed.isLoggedIn && parsed.token && parsed.user) {
        return parsed;
      }
    }
  } catch {
    // 解析失败
  }
  return { isLoggedIn: false, user: null, token: null };
}

// ========== API 调用 ==========

async function apiPost(path: string, body: unknown): Promise<Response> {
  return fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function apiGet(path: string, token: string): Promise<Response> {
  return fetch(path, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });
}

// ========== 登录/注册逻辑 ==========

async function handleRegister(email: string, password: string, name: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await apiPost('/api/auth/register', { email, password, name });
    const data = await res.json() as { user?: { id: string; email: string; user_metadata?: { name?: string } }; session?: { access_token: string }; error?: string };

    if (!res.ok || data.error) {
      return { success: false, error: data.error || '注册失败' };
    }

    // 注册成功后自动登录
    const token = data.session?.access_token;
    const user = data.user;
    if (token && user) {
      currentState = {
        isLoggedIn: true,
        token,
        user: {
          id: user.id,
          email: user.email || email,
          name: user.user_metadata?.name || name || email.split('@')[0],
        },
      };
      saveAuthState(currentState);
      notifyListeners();
      return { success: true };
    }

    // 需要 email 确认
    return { success: false, error: '注册成功，请查收邮箱确认后登录' };
  } catch {
    return { success: false, error: '网络错误，请稍后重试' };
  }
}

async function handleLogin(email: string, password: string): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await apiPost('/api/auth/login', { email, password });
    const data = await res.json() as { user?: { id: string; email: string; user_metadata?: { name?: string } }; session?: { access_token: string }; error?: string };

    if (!res.ok || data.error) {
      return { success: false, error: data.error || '登录失败' };
    }

    const token = data.session?.access_token;
    const user = data.user;
    if (token && user) {
      currentState = {
        isLoggedIn: true,
        token,
        user: {
          id: user.id,
          email: user.email || email,
          name: user.user_metadata?.name || email.split('@')[0],
        },
      };
      saveAuthState(currentState);
      notifyListeners();
      return { success: true };
    }

    return { success: false, error: '登录失败' };
  } catch {
    return { success: false, error: '网络错误，请稍后重试' };
  }
}

function handleLogout(): void {
  currentState = { isLoggedIn: false, user: null, token: null };
  localStorage.removeItem(STORAGE_KEY);
  notifyListeners();
  updateAuthUI();
}

// 验证 token 是否仍然有效
async function validateToken(): Promise<boolean> {
  if (!currentState.token) return false;

  try {
    const res = await apiGet('/api/auth/me', currentState.token);
    if (!res.ok) {
      handleLogout();
      return false;
    }
    const data = await res.json() as { user?: { id: string; email: string; user_metadata?: { name?: string } } };
    if (data.user) {
      currentState.user = {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || data.user.email.split('@')[0],
      };
      saveAuthState(currentState);
      updateAuthUI();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// ========== UI ==========

let modalEl: HTMLDivElement | null = null;

function createModal(): HTMLDivElement {
  const modal = document.createElement('div');
  modal.id = 'auth-modal';
  modal.innerHTML = `
    <style>
      #auth-modal {
        position: fixed;
        top: 0; left: 0; right: 0; bottom: 0;
        z-index: 9999;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(0,0,0,0.6);
        backdrop-filter: blur(4px);
        font-family: 'Noto Serif SC', serif;
      }
      #auth-modal.show { display: flex; }
      .auth-card {
        background: linear-gradient(135deg, #2a1a0e 0%, #1a0f0a 100%);
        border: 1px solid rgba(218,165,32,0.3);
        border-radius: 12px;
        padding: 32px;
        width: 360px;
        max-width: 90vw;
        box-shadow: 0 20px 60px rgba(0,0,0,0.5);
      }
      .auth-card h2 {
        color: #DAA520;
        font-size: 20px;
        text-align: center;
        margin-bottom: 24px;
        letter-spacing: 2px;
      }
      .auth-tabs {
        display: flex;
        gap: 0;
        margin-bottom: 20px;
        border-bottom: 1px solid rgba(218,165,32,0.2);
      }
      .auth-tab {
        flex: 1;
        padding: 8px 0;
        text-align: center;
        color: rgba(245,245,220,0.5);
        font-size: 14px;
        cursor: pointer;
        border-bottom: 2px solid transparent;
        transition: all 0.2s;
        background: none;
        border-top: none;
        border-left: none;
        border-right: none;
        font-family: inherit;
      }
      .auth-tab.active {
        color: #DAA520;
        border-bottom-color: #DAA520;
      }
      .auth-form { display: none; }
      .auth-form.active { display: block; }
      .auth-field {
        margin-bottom: 16px;
      }
      .auth-field label {
        display: block;
        color: rgba(245,245,220,0.7);
        font-size: 12px;
        margin-bottom: 6px;
      }
      .auth-field input {
        width: 100%;
        padding: 10px 12px;
        background: rgba(255,255,255,0.06);
        border: 1px solid rgba(218,165,32,0.2);
        border-radius: 6px;
        color: #F5F5DC;
        font-size: 14px;
        font-family: inherit;
        outline: none;
        transition: border-color 0.2s;
      }
      .auth-field input:focus {
        border-color: rgba(218,165,32,0.5);
      }
      .auth-field input::placeholder {
        color: rgba(245,245,220,0.3);
      }
      .auth-error {
        color: #e74c3c;
        font-size: 12px;
        text-align: center;
        min-height: 18px;
        margin-bottom: 8px;
      }
      .auth-btn {
        width: 100%;
        padding: 12px;
        background: linear-gradient(135deg, #DAA520, #B8860B);
        color: #1a0f0a;
        border: none;
        border-radius: 6px;
        font-size: 15px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        letter-spacing: 1px;
        transition: opacity 0.2s;
      }
      .auth-btn:hover { opacity: 0.9; }
      .auth-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      .auth-close {
        position: absolute;
        top: 12px; right: 16px;
        background: none; border: none;
        color: rgba(245,245,220,0.4);
        font-size: 20px;
        cursor: pointer;
        padding: 4px;
        line-height: 1;
      }
      .auth-close:hover { color: rgba(245,245,220,0.8); }
    </style>
    <div class="auth-card" style="position:relative;">
      <button class="auth-close" id="auth-close-btn">&times;</button>
      <h2>窑窑领先</h2>
      <div class="auth-tabs">
        <button class="auth-tab active" data-tab="login">登录</button>
        <button class="auth-tab" data-tab="register">注册</button>
      </div>
      <!-- 登录表单 -->
      <form class="auth-form active" id="auth-login-form">
        <div class="auth-field">
          <label>邮箱</label>
          <input type="email" id="login-email" placeholder="请输入邮箱" required />
        </div>
        <div class="auth-field">
          <label>密码</label>
          <input type="password" id="login-password" placeholder="请输入密码" required />
        </div>
        <div class="auth-error" id="login-error"></div>
        <button type="submit" class="auth-btn" id="login-btn">登录</button>
      </form>
      <!-- 注册表单 -->
      <form class="auth-form" id="auth-register-form">
        <div class="auth-field">
          <label>用户名</label>
          <input type="text" id="register-name" placeholder="起个窑名" required />
        </div>
        <div class="auth-field">
          <label>邮箱</label>
          <input type="email" id="register-email" placeholder="请输入邮箱" required />
        </div>
        <div class="auth-field">
          <label>密码</label>
          <input type="password" id="register-password" placeholder="至少6位" required minlength="6" />
        </div>
        <div class="auth-error" id="register-error"></div>
        <button type="submit" class="auth-btn" id="register-btn">注册</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  // Tab 切换
  const tabs = modal.querySelectorAll<HTMLButtonElement>('.auth-tab');
  const forms = modal.querySelectorAll<HTMLFormElement>('.auth-form');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      forms.forEach(f => f.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      if (target === 'login') {
        modal.querySelector('#auth-login-form')?.classList.add('active');
      } else {
        modal.querySelector('#auth-register-form')?.classList.add('active');
      }
    });
  });

  // 关闭
  modal.querySelector('#auth-close-btn')?.addEventListener('click', hideModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) hideModal();
  });

  // 登录提交
  modal.querySelector('#auth-login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (modal.querySelector('#login-email') as HTMLInputElement).value.trim();
    const password = (modal.querySelector('#login-password') as HTMLInputElement).value;
    const errorEl = modal.querySelector('#login-error') as HTMLElement;
    const btn = modal.querySelector('#login-btn') as HTMLButtonElement;

    errorEl.textContent = '';
    btn.disabled = true;
    btn.textContent = '登录中...';

    const result = await handleLogin(email, password);
    if (result.success) {
      hideModal();
    } else {
      errorEl.textContent = result.error || '登录失败';
    }
    btn.disabled = false;
    btn.textContent = '登录';
  });

  // 注册提交
  modal.querySelector('#auth-register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = (modal.querySelector('#register-name') as HTMLInputElement).value.trim();
    const email = (modal.querySelector('#register-email') as HTMLInputElement).value.trim();
    const password = (modal.querySelector('#register-password') as HTMLInputElement).value;
    const errorEl = modal.querySelector('#register-error') as HTMLElement;
    const btn = modal.querySelector('#register-btn') as HTMLButtonElement;

    errorEl.textContent = '';
    btn.disabled = true;
    btn.textContent = '注册中...';

    const result = await handleRegister(email, password, name);
    if (result.success) {
      hideModal();
    } else {
      errorEl.textContent = result.error || '注册失败';
    }
    btn.disabled = false;
    btn.textContent = '注册';
  });

  return modal;
}

function showModal(): void {
  if (!modalEl) modalEl = createModal();
  modalEl.classList.add('show');
}

function hideModal(): void {
  if (modalEl) modalEl.classList.remove('show');
}

// ========== 左上角用户按钮 ==========

function createAuthButton(): HTMLElement {
  const btn = document.createElement('div');
  btn.id = 'auth-button';
  btn.innerHTML = `
    <style>
      #auth-button {
        position: fixed;
        top: 16px;
        left: 16px;
        z-index: 1000;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 14px;
        background: rgba(26,15,10,0.85);
        border: 1px solid rgba(218,165,32,0.25);
        border-radius: 20px;
        cursor: pointer;
        transition: all 0.2s;
        backdrop-filter: blur(8px);
        font-family: 'Noto Serif SC', serif;
      }
      #auth-button:hover {
        border-color: rgba(218,165,32,0.5);
        background: rgba(26,15,10,0.95);
      }
      .auth-avatar {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: linear-gradient(135deg, #DAA520, #8B6914);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        color: #1a0f0a;
        font-weight: 600;
      }
      .auth-name {
        color: #F5F5DC;
        font-size: 13px;
        max-width: 100px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .auth-login-text {
        color: rgba(245,245,220,0.7);
        font-size: 13px;
      }
      .auth-dropdown {
        position: absolute;
        top: 100%;
        left: 0;
        margin-top: 8px;
        background: rgba(26,15,10,0.95);
        border: 1px solid rgba(218,165,32,0.25);
        border-radius: 8px;
        min-width: 140px;
        display: none;
        overflow: hidden;
        backdrop-filter: blur(8px);
      }
      .auth-dropdown.show { display: block; }
      .auth-dropdown-item {
        padding: 10px 16px;
        color: #F5F5DC;
        font-size: 13px;
        cursor: pointer;
        transition: background 0.15s;
      }
      .auth-dropdown-item:hover {
        background: rgba(218,165,32,0.15);
      }
    </style>
    <div class="auth-avatar" id="auth-avatar-icon">?</div>
    <span class="auth-login-text" id="auth-display-text">登录</span>
    <div class="auth-dropdown" id="auth-dropdown">
      <div class="auth-dropdown-item" id="auth-logout-btn">退出登录</div>
    </div>
  `;

  document.body.appendChild(btn);

  // 点击逻辑
  btn.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    // 点击退出
    if (target.id === 'auth-logout-btn' || target.closest('#auth-logout-btn')) {
      handleLogout();
      const dropdown = btn.querySelector('#auth-dropdown') as HTMLElement;
      dropdown.classList.remove('show');
      return;
    }
    // 点击 dropdown 内部
    if (target.closest('.auth-dropdown')) return;

    if (currentState.isLoggedIn) {
      // 已登录 → 显示下拉菜单
      const dropdown = btn.querySelector('#auth-dropdown') as HTMLElement;
      dropdown.classList.toggle('show');
    } else {
      // 未登录 → 显示登录弹窗
      showModal();
    }
  });

  // 点击其他地方关闭下拉
  document.addEventListener('click', (e) => {
    if (!btn.contains(e.target as Node)) {
      const dropdown = btn.querySelector('#auth-dropdown') as HTMLElement;
      dropdown.classList.remove('show');
    }
  });

  return btn;
}

function updateAuthUI(): void {
  const btn = document.getElementById('auth-button');
  if (!btn) return;

  const avatarIcon = btn.querySelector('#auth-avatar-icon') as HTMLElement;
  const displayText = btn.querySelector('#auth-display-text') as HTMLElement;

  if (currentState.isLoggedIn && currentState.user) {
    const firstChar = currentState.user.name.charAt(0).toUpperCase();
    avatarIcon.textContent = firstChar;
    displayText.textContent = currentState.user.name;
    displayText.className = 'auth-name';
  } else {
    avatarIcon.textContent = '?';
    displayText.textContent = '登录';
    displayText.className = 'auth-login-text';
  }
}

// ========== 初始化 ==========

export function initAuth(): void {
  // 从 localStorage 恢复状态
  currentState = loadAuthState();

  // 创建左上角按钮
  createAuthButton();
  updateAuthUI();

  // 后台验证 token
  if (currentState.isLoggedIn && currentState.token) {
    validateToken();
  }
}

// 获取认证头 (用于 API 调用)
export function getAuthHeaders(): Record<string, string> {
  if (!currentState.token) return {};
  return {
    'Authorization': `Bearer ${currentState.token}`,
    'Content-Type': 'application/json',
  };
}

// 便捷方法：检查是否已登录
export function isLoggedIn(): boolean {
  return currentState.isLoggedIn;
}
