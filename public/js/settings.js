let settingsSection = 'family';

function showSettingsSection(section) {
  if (!['family', 'school', 'preferences', 'connections', 'security'].includes(section)) section = 'family';
  settingsSection = section;
  document.querySelectorAll('[data-settings-section]').forEach(el => { el.hidden = el.dataset.settingsSection !== section; });
  document.querySelectorAll('[data-settings-nav]').forEach(el => {
    if (el.dataset.settingsNav === section) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  const parent = document.getElementById('connections-parent-only');
  if (parent) parent.hidden = isKidSession();
  const notice = document.getElementById('kid-connections-notice');
  if (notice) notice.hidden = !isKidSession();
  if (section === 'connections') {
    renderHermesHelpSettings();
    renderHermesMemorySettings();
    renderAssistantChoice();
    renderConnectedApps();
    renderDisplaySettingsLink();
  }
}

function renderDisplaySettingsLink() {
  const parent = document.getElementById('connections-parent-only');
  let card = document.getElementById('family-display-settings');
  if (!parent || isKidSession() || !currentFamily?.id) {
    card?.remove();
    return;
  }
  if (card) return;
  card = document.createElement('section');
  card.id = 'family-display-settings';
  card.className = 'settings-subcard';
  const title = document.createElement('h3');
  title.textContent = 'Family displays';
  const detail = document.createElement('p');
  detail.className = 'text-muted';
  detail.textContent = 'Pair a Portal to show your family calendar, homework and meals. Choose what it shows and disconnect it here.';
  const link = document.createElement('a');
  link.href = '/displays';
  link.className = 'btn-secondary';
  link.textContent = 'Manage displays';
  card.append(title, detail, link);
  parent.appendChild(card);
}

// The server owns defaults. Never imply that an unloaded preference is off.
let hermesHelpState = null;
const hermesHelpTopics = [
  ['schoolDay', 'School day updates', 'When lessons and activities end, so you know who’s coming home.'],
  ['homework', 'Homework check-ins', 'Evening nudges for kids, and a homework summary for parents.'],
  ['dinner', 'Dinner & meal planning', 'Offers to plan tonight’s dinner and draft next week’s meals.'],
  ['followUps', 'Chat follow-ups', 'If something asked for in family chat isn’t done after a few hours, Cuety checks with a parent. Never about a kid ignoring something.'],
  ['routines', 'Usual week', 'On Sunday evening, flags weekly things (like swim) that aren’t on next week’s calendar.'],
  ['summaries', 'Morning summary', 'One message around 7am with today’s plan.'],
];

function hermesHelpScope() {
  return !isKidSession() && sessionUser?.id && currentFamily?.id
    ? JSON.stringify([sessionUser.id, currentFamily.id]) : '';
}

function hermesHelpIsCurrent(state) {
  return hermesHelpState === state && state.scope === hermesHelpScope();
}

async function requestHermesHelpSettings(helpsWith) {
  const response = await fetch('/api/hermes/settings', {
    method: helpsWith ? 'PUT' : 'GET', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...(helpsWith ? { body: JSON.stringify({ helpsWith }) } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Could not update Cuety preferences. Try again.');
  if (!hermesHelpTopics.every(([key]) => typeof data.helpsWith?.[key] === 'boolean')) {
    throw new Error('Could not load Cuety preferences. Try again.');
  }
  return data.helpsWith;
}

function renderHermesHelpSettings() {
  const scope = hermesHelpScope();
  const parent = document.getElementById('connections-parent-only');
  let card = document.getElementById('hermes-help-settings');
  if (!scope || !parent) {
    hermesHelpState = null;
    card?.remove();
    return;
  }
  if (!card) {
    card = document.createElement('section');
    card.id = 'hermes-help-settings';
    card.className = 'settings-subcard';
    parent.appendChild(card);
  }
  if (hermesHelpState?.scope !== scope) {
    hermesHelpState = { scope, topics: null, loading: true, saving: false, error: '', saved: false };
    loadHermesHelpSettings();
  }
  const state = hermesHelpState;
  const topics = state.preview || state.topics;
  card.innerHTML = `<h3>Cuety helps with</h3>
    <p class="text-muted">Choose what Cuety helps with for your whole family. Requests that need a parent’s approval always stay on.</p>
    ${hermesHelpTopics.map(([key, title, detail]) => `<label class="hermes-help-option">
      <span><strong>${title}</strong><span class="text-muted">${detail}</span></span>
      <input type="checkbox" data-hermes-topic="${key}" aria-label="${title}"${topics?.[key] ? ' checked' : ''}${!state.topics || state.loading || state.saving ? ' disabled' : ''}>
    </label>`).join('')}
    <p class="hermes-help-status${state.error ? ' error-msg' : ' text-muted'}" role="status" aria-live="polite">${esc(state.error || (state.loading ? 'Loading preferences…' : state.saving ? 'Saving preferences…' : state.saved ? 'Preferences saved.' : 'Changes save immediately.'))}</p>
    ${state.error ? '<button type="button" class="btn-secondary" data-hermes-help-retry>Try again</button>' : ''}`;
  card.querySelectorAll('[data-hermes-topic]').forEach((input) => {
    input.addEventListener('change', () => saveHermesHelpSetting(input.dataset.hermesTopic, input.checked));
  });
  card.querySelector('[data-hermes-help-retry]')?.addEventListener('click', loadHermesHelpSettings);
}

async function loadHermesHelpSettings() {
  const state = hermesHelpState;
  if (!state || !hermesHelpIsCurrent(state) || state.saving) return;
  state.loading = true;
  state.error = '';
  renderHermesHelpSettings();
  try {
    const topics = await requestHermesHelpSettings();
    if (!hermesHelpIsCurrent(state)) return;
    state.topics = topics;
  } catch (error) {
    if (!hermesHelpIsCurrent(state)) return;
    state.error = error.message || 'Could not load preferences. Try again.';
  } finally {
    if (hermesHelpIsCurrent(state)) {
      state.loading = false;
      renderHermesHelpSettings();
    }
  }
}

async function saveHermesHelpSetting(key, value) {
  const state = hermesHelpState;
  if (!state || !hermesHelpIsCurrent(state) || !state.topics || state.loading || state.saving
      || !hermesHelpTopics.some(([topic]) => topic === key)) return;
  state.saving = true;
  state.saved = false;
  state.error = '';
  state.preview = { ...state.topics, [key]: value };
  renderHermesHelpSettings();
  try {
    const topics = await requestHermesHelpSettings({ [key]: value });
    if (!hermesHelpIsCurrent(state)) return;
    state.topics = topics;
    state.saved = true;
  } catch (error) {
    if (!hermesHelpIsCurrent(state)) return;
    state.error = error.message || 'Could not save preferences. Try again.';
  } finally {
    if (hermesHelpIsCurrent(state)) {
      state.preview = null;
      state.saving = false;
      renderHermesHelpSettings();
      document.querySelector(`[data-hermes-topic="${key}"]`)?.focus();
    }
  }
}

// What Cuety remembers: family notes it reads before every reply. Notes it
// picked up from family chat are marked so a parent can remove a wrong one.
let hermesMemoryState = null;

async function requestHermesNotes(method = 'GET', { text, id } = {}) {
  const response = await fetch(id ? `/api/hermes/notes/${encodeURIComponent(id)}` : '/api/hermes/notes', {
    method, credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...(text ? { body: JSON.stringify({ text }) } : {}),
  });
  const data = await response.json();
  if (!response.ok || !Array.isArray(data.notes)) throw new Error(data.error || 'Could not load what Cuety remembers. Try again.');
  return data.notes;
}

function renderHermesMemorySettings() {
  const scope = hermesHelpScope();
  const parent = document.getElementById('connections-parent-only');
  let card = document.getElementById('hermes-memory-settings');
  if (!scope || !parent) {
    hermesMemoryState = null;
    card?.remove();
    return;
  }
  if (!card) {
    card = document.createElement('section');
    card.id = 'hermes-memory-settings';
    card.className = 'settings-subcard';
    parent.appendChild(card);
  }
  if (hermesMemoryState?.scope !== scope) {
    hermesMemoryState = { scope, notes: null, busy: true, error: '' };
    loadHermesNotes();
  }
  const state = hermesMemoryState;
  const notes = state.notes || [];
  card.innerHTML = `<h3>What Cuety remembers</h3>
    <p class="text-muted">Cuety reads these before every reply. Tell Cuety “remember …” in chat, or add one here.</p>
    ${state.notes && !notes.length ? '<p class="text-muted">Nothing yet.</p>' : ''}
    <ul class="hermes-memory-list">${notes.map((n) => `<li>
      <span>${esc(n.text)}${n.source === 'chat' ? ' <span class="text-muted">(learned from chat)</span>' : ''}</span>
      <button type="button" class="btn-secondary" data-hermes-note-remove="${esc(n.id)}" aria-label="Forget: ${esc(n.text)}"${state.busy ? ' disabled' : ''}>Forget</button>
    </li>`).join('')}</ul>
    <form data-hermes-note-form class="hermes-memory-form">
      <input type="text" maxlength="200" placeholder="e.g. Dinner is at 7pm" aria-label="New note for Cuety"${state.busy ? ' disabled' : ''}>
      <button type="submit" class="btn-secondary"${state.busy ? ' disabled' : ''}>Add</button>
    </form>
    ${state.error ? `<p class="error-msg" role="status">${esc(state.error)}</p>` : ''}`;
  card.querySelectorAll('[data-hermes-note-remove]').forEach((button) => {
    button.addEventListener('click', () => changeHermesNotes('DELETE', { id: button.dataset.hermesNoteRemove }));
  });
  card.querySelector('[data-hermes-note-form]')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = event.target.querySelector('input')?.value.trim();
    if (text) changeHermesNotes('POST', { text });
  });
}

async function loadHermesNotes() { return changeHermesNotes('GET'); }

async function changeHermesNotes(method, args) {
  const state = hermesMemoryState;
  if (!state) return;
  state.busy = true;
  state.error = '';
  if (method !== 'GET') renderHermesMemorySettings();
  try {
    const notes = await requestHermesNotes(method, args);
    if (hermesMemoryState === state) state.notes = notes;
  } catch (error) {
    if (hermesMemoryState === state) state.error = error.message;
  } finally {
    if (hermesMemoryState === state) {
      state.busy = false;
      renderHermesMemorySettings();
    }
  }
}

// ---------- Connected apps (MCP connector, docs/MCP-CONNECTOR.md) ----------
let connectedAppsState = null;

function renderConnectedApps() {
  const scope = hermesHelpScope();
  const parent = document.getElementById('connections-parent-only');
  let card = document.getElementById('connected-apps-settings');
  if (!scope || !parent) {
    connectedAppsState = null;
    card?.remove();
    return;
  }
  if (!card) {
    card = document.createElement('section');
    card.id = 'connected-apps-settings';
    card.className = 'settings-subcard';
    parent.appendChild(card);
  }
  if (connectedAppsState?.scope !== scope) {
    connectedAppsState = { scope, data: null, busy: true, error: '' };
    loadConnectedApps();
  }
  const state = connectedAppsState;
  const data = state.data;
  const list = data?.connections || [];
  const when = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'never');
  if (data && !data.enabled && !list.length) {
    card.hidden = true;
    return;
  }
  card.hidden = false;
  card.innerHTML = `<h3>Connected apps</h3>
    <p class="text-muted">Apps like Claude can read your family's plans when you connect them. Add FamETC as a custom connector with <code>${esc(data?.serverUrl || 'https://www.fametc.com/mcp')}</code>.</p>
    ${data && !list.length ? '<p class="text-muted">No apps connected.</p>' : ''}
    <ul class="hermes-memory-list">${list.map((c) => `<li>
      <span><strong>${esc(c.clientName)}</strong> · ${c.canWrite ? 'can read and make changes' : 'read only'}<br><span class="text-muted">Connected ${esc(when(c.connectedAt))} · last used ${esc(when(c.lastUsedAt))}</span></span>
      <button type="button" class="btn-secondary" data-connected-app-remove="${esc(c.id)}" aria-label="Disconnect ${esc(c.clientName)}"${state.busy ? ' disabled' : ''}>Disconnect</button>
    </li>`).join('')}</ul>
    ${state.error ? `<p class="error-msg" role="status">${esc(state.error)}</p>` : ''}`;
  card.querySelectorAll('[data-connected-app-remove]').forEach((button) => {
    button.addEventListener('click', () => disconnectConnectedApp(button.dataset.connectedAppRemove));
  });
}

async function loadConnectedApps() {
  const state = connectedAppsState;
  if (!state) return;
  try {
    const response = await fetch('/api/mcp/connections', { credentials: 'same-origin' });
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.connections)) throw new Error(data.error || 'Could not load connected apps.');
    if (connectedAppsState === state) state.data = data;
  } catch (error) {
    if (connectedAppsState === state) state.error = error.message;
  } finally {
    if (connectedAppsState === state) {
      state.busy = false;
      renderConnectedApps();
    }
  }
}

async function disconnectConnectedApp(id) {
  const state = connectedAppsState;
  if (!state || state.busy) return;
  state.busy = true;
  state.error = '';
  renderConnectedApps();
  try {
    const response = await fetch(`/api/mcp/connections/${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'same-origin' });
    if (!response.ok && response.status !== 404) throw new Error('Could not disconnect that app. Try again.');
  } catch (error) {
    if (connectedAppsState === state) state.error = error.message;
  }
  if (connectedAppsState === state) loadConnectedApps();
}

// Who answers as Cuety for this parent: the built-in assistant or an
// outside app such as Cuety (lib/external-assistant.js).
let assistantChoiceState = null;

function renderAssistantChoice() {
  const scope = hermesHelpScope();
  const parent = document.getElementById('connections-parent-only');
  let card = document.getElementById('assistant-choice-settings');
  if (!scope || !parent) {
    assistantChoiceState = null;
    card?.remove();
    return;
  }
  if (!card) {
    card = document.createElement('section');
    card.id = 'assistant-choice-settings';
    card.className = 'settings-subcard';
    parent.appendChild(card);
  }
  if (assistantChoiceState?.scope !== scope) {
    assistantChoiceState = { scope, data: null, busy: true, error: '', saved: '' };
    loadAssistantChoice();
  }
  const state = assistantChoiceState;
  const a = state.data?.assistant;
  const external = a?.mode === 'external';
  const delivery = a?.lastDelivery;
  const deliveryLine = !external ? '' : !a.webhookUrl
    ? `<p class="text-muted">No webhook: ${esc(a.appName)} picks up messages by checking FamETC (${a.pending} waiting).</p>`
    : delivery
      ? `<p class="${delivery.ok ? 'text-muted' : 'error-msg'}">Last hand-off ${delivery.ok ? 'worked' : `failed (${esc(delivery.error || `HTTP ${delivery.status}`)})`} · ${esc(new Date(delivery.at).toLocaleString())}</p>`
      : '<p class="text-muted">No messages handed off yet.</p>';
  const off = state.data?.builtin?.disabledReason;
  card.innerHTML = `<h3>Family assistant</h3>
    <p class="text-muted">Choose what powers Cuety for you: in your private Cuety chat and when you write @Cuety in the family room. Only your own messages are sent; the other parent's and the kids' never are.</p>
    <form id="assistant-choice-form">
      <label class="opt"><input type="radio" name="assistant-mode" value="builtin"${external ? '' : ' checked'}> <span><strong>Built in</strong> (FamETC's own assistant)${!external && off ? `<br><span class="text-muted">${esc(off)}</span>` : ''}</span></label>
      <label class="opt"><input type="radio" name="assistant-mode" value="external"${external ? ' checked' : ''}> <span><strong>Cuety app</strong> (your Cuety bot, or another app connected under Connected apps)</span></label>
      <div id="assistant-external-fields"${external ? '' : ' hidden'}>
        <label>Webhook link (optional)<input type="url" name="webhookUrl" inputmode="url" autocomplete="off" placeholder="https://…" value="${esc(a?.webhookUrl || '')}"></label>
        <label>Signing secret<input type="password" name="secret" autocomplete="off" placeholder="${a?.webhookUrl ? 'Saved. Paste a new one to replace it' : 'whsec_…'}"></label>
        <p class="text-muted">The webhook hands your message over straight away. Without one, the app checks FamETC for new messages. It answers and makes changes through the FamETC connector, so connect it under Connected apps with "Also allow changes" ticked.</p>
        ${deliveryLine}
      </div>
      <button type="submit" class="btn-primary"${state.busy ? ' disabled' : ''}>Save</button>
      ${state.saved ? `<span class="text-muted" role="status">${esc(state.saved)}</span>` : ''}
    </form>
    ${state.error ? `<p class="error-msg" role="status">${esc(state.error)}</p>` : ''}`;
  const form = card.querySelector('#assistant-choice-form');
  form.querySelectorAll('input[name="assistant-mode"]').forEach((input) => {
    input.addEventListener('change', () => { form.querySelector('#assistant-external-fields').hidden = form.elements['assistant-mode'].value !== 'external'; });
  });
  form.addEventListener('submit', (event) => { event.preventDefault(); saveAssistantChoice(form); });
}

async function loadAssistantChoice() {
  const state = assistantChoiceState;
  if (!state) return;
  try {
    const response = await fetch('/api/hermes/assistant', { credentials: 'same-origin' });
    const data = await response.json();
    if (!response.ok || !data.assistant) throw new Error(data.error || 'Could not load your assistant choice.');
    if (assistantChoiceState === state) state.data = data;
  } catch (error) {
    if (assistantChoiceState === state) state.error = error.message;
  } finally {
    if (assistantChoiceState === state) { state.busy = false; renderAssistantChoice(); }
  }
}

async function saveAssistantChoice(form) {
  const state = assistantChoiceState;
  if (!state || state.busy) return;
  const mode = form.elements['assistant-mode'].value;
  const body = mode === 'external'
    ? { mode, app: 'cuety', webhookUrl: form.elements.webhookUrl.value.trim(), secret: form.elements.secret.value.trim() }
    : { mode: 'builtin' };
  state.busy = true; state.error = ''; state.saved = '';
  renderAssistantChoice();
  try {
    const response = await fetch('/api/hermes/assistant', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not save. Try again.');
    if (assistantChoiceState === state) { state.data = Object.assign({}, state.data, { assistant: data.assistant }); state.saved = 'Saved.'; }
  } catch (error) {
    if (assistantChoiceState === state) state.error = error.message;
  } finally {
    if (assistantChoiceState === state) { state.busy = false; renderAssistantChoice(); }
  }
}

function kidAvatarMarkup(id) {
  const kid = ((currentFamily && currentFamily.kids) || []).find(k => k.id === id);
  if (!kid) return '';
  const photo = typeof kid.photo === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(kid.photo) && kid.photo.length <= 90000 ? kid.photo : '';
  return `<span class="kid-profile-avatar" style="--profile-color:${kidColorFor(id)}" aria-hidden="true">${photo ? `<img src="${photo}" alt="">` : esc((kid.name || '?')[0].toUpperCase())}</span>`;
}

function renderKidProfileEditor(kid) {
  return `<details class="kid-profile-editor" data-kid-editor="${esc(kid.id)}">
    <summary>${kidAvatarMarkup(kid.id)}<span class="kid-profile-name"><strong>${esc(kid.name)}</strong><span>${esc(kid.grade || 'Kid profile')}</span></span><span class="kid-profile-edit-label">Edit profile</span></summary>
    <form data-kid-id="${esc(kid.id)}" onsubmit="saveKidAppearance(event, this)">
      <p class="text-muted">This picture and color appear across your family’s calendars and chat.</p>
      <div class="kid-appearance-fields">
        <label>Profile color<input type="color" name="color" value="${/^#[0-9a-f]{6}$/i.test(kid.color) ? kid.color : '#6C63FF'}" oninput="previewKidColor(this)"></label>
        <label>Profile picture<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" onchange="prepareKidPhoto(this)"></label>
      </div>
      <div class="kid-appearance-preview">${kidAvatarMarkup(kid.id)}<span>Profile preview</span><button type="button" class="btn-secondary" onclick="clearKidPhoto(this.form)">Remove picture</button></div>
      <div class="kid-profile-actions"><button type="submit" class="btn-primary">Save profile</button><button type="button" class="btn-secondary" onclick="cancelKidAppearance(this.form)">Cancel</button><button type="button" class="kid-remove-button" onclick="handleRemoveKid('${esc(kid.id)}')">Remove child</button></div>
      <p class="kid-profile-status" role="status" aria-live="polite"></p>
    </form>
  </details>`;
}

function previewKidColor(input) {
  input.form.querySelector('.kid-appearance-preview .kid-profile-avatar').style.setProperty('--profile-color', input.value);
}

function cancelKidAppearance(form) {
  // Invalidates an in-flight image conversion before restoring the saved profile.
  form._photoVersion = (form._photoVersion || 0) + 1;
  renderManageFamily();
}

function clearKidPhoto(form) {
  form._photoVersion = (form._photoVersion || 0) + 1;
  form._kidPhoto = '';
  form._photoLoading = false;
  form.elements.photo.value = '';
  form.querySelector('[type=submit]').disabled = false;
  const kid = currentFamily.kids.find(k => k.id === form.dataset.kidId);
  form.querySelector('.kid-appearance-preview .kid-profile-avatar').textContent = (kid.name || '?')[0].toUpperCase();
  form.querySelector('.kid-profile-status').textContent = 'Picture removed from preview. Save profile to apply.';
}

async function prepareKidPhoto(input) {
  const file = input.files[0], form = input.form;
  if (!file) return;
  const status = form.querySelector('.kid-profile-status');
  const version = form._photoVersion = (form._photoVersion || 0) + 1;
  const saveButton = form.querySelector('[type=submit]');
  let url;
  try {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error('Choose a JPG, PNG, or WebP picture smaller than 10 MB.');
    form._photoLoading = true; saveButton.disabled = true;
    status.textContent = 'Preparing picture…';
    url = URL.createObjectURL(file);
    const img = new Image(); img.src = url; await img.decode();
    if (form._photoVersion !== version || !form.isConnected) return;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 160;
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff'; context.fillRect(0, 0, 160, 160);
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    context.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 160, 160);
    form._kidPhoto = canvas.toDataURL('image/jpeg', 0.85);
    const preview = document.createElement('img'); preview.src = form._kidPhoto; preview.alt = '';
    form.querySelector('.kid-appearance-preview .kid-profile-avatar').replaceChildren(preview);
    status.textContent = 'Picture ready. Save profile to apply.';
  } catch (error) {
    if (form._photoVersion === version) { status.textContent = error.message || 'Could not read that picture. Try a different image.'; input.value = ''; }
  } finally {
    if (url) URL.revokeObjectURL(url);
    if (form._photoVersion === version) { form._photoLoading = false; saveButton.disabled = false; }
  }
}

async function saveKidAppearance(event, form) {
  event.preventDefault();
  if (isKidSession() || form._saving || form._photoLoading) return;
  const status = form.querySelector('.kid-profile-status');
  const patch = { color: form.elements.color.value };
  if (form._kidPhoto !== undefined) patch.photo = form._kidPhoto;
  form._saving = true;
  form.querySelectorAll('input, button').forEach(el => { el.disabled = true; });
  status.textContent = 'Saving profile…';
  try {
    const response = await window.auth.updateKid(form.dataset.kidId, patch);
    if (!response.family) throw new Error('Could not save your changes. Try again.');
    currentFamily = response.family; save('fam_family', currentFamily);
    renderManageFamily(); renderKidSwitcher(); renderCalendar(); renderTodayScreen();
    renderChatMessages(); renderChatDockAvatars(); renderHomeworkHub(); renderGoalsHub(); renderActivitiesHub();
    const editor = [...document.querySelectorAll('[data-kid-editor]')].find(el => el.dataset.kidEditor === form.dataset.kidId);
    if (editor) {
      editor.open = true;
      editor.querySelector('.kid-profile-status').textContent = 'Profile saved.';
      editor.querySelector('[type=submit]').focus({ preventScroll: true });
    }
  } catch (error) {
    status.textContent = error.message || 'Could not save your changes. Try again.';
  } finally {
    form._saving = false;
    form.querySelectorAll('input, button').forEach(el => { el.disabled = false; });
  }
}
