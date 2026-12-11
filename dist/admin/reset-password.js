(async function () {
  'use strict';
  const api = window.XW_SUPABASE;
  const status = document.querySelector('#recoveryStatus');
  const form = document.querySelector('#recoveryForm');
  const params = new URLSearchParams(location.hash.slice(1));
  let token = params.get('access_token');
  const type = params.get('type');
  const error = params.get('error_description');
  history.replaceState(null, '', location.pathname);
  if (error || !token || type !== 'recovery') {
    status.textContent = '恢复链接无效或已过期，请从最新的密码恢复邮件重新进入。';
    token = null;
    return;
  }
  try {
    const session = { access_token: token };
    const user = await api.getUser(session);
    const roles = await api.select('admin_users', { select: 'user_id', user_id: 'eq.' + user.id }, session);
    if (!roles.length) throw new Error('此账号没有现货管理权限。');
    status.textContent = '正在为 ' + user.email + ' 重设现货后台密码。';
    form.hidden = false;
  } catch (error) {
    status.textContent = error.message;
    token = null;
    return;
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const password = document.querySelector('#newPassword');
    const confirmation = document.querySelector('#confirmPassword');
    if (password.value !== confirmation.value) {
      status.textContent = '两次输入的密码不一致。';
      return;
    }
    const button = form.querySelector('button');
    button.disabled = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(api.config.url + '/auth/v1/user', {
        method: 'PUT',
        headers: { apikey: api.config.anonKey, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.value }),
        signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.msg || result.message || '保存失败，请重试。');
      form.reset();
      form.hidden = true;
      status.textContent = '现货后台密码已更新，请返回后台使用新密码登录。';
      token = null;
    } catch (error) {
      status.textContent = error.name === 'AbortError' ? '请求超时，请重试。' : error.message;
    } finally {
      clearTimeout(timeout);
      button.disabled = false;
    }
  });
})();
