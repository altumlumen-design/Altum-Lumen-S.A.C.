import { ENDPOINT } from './config.js?v=2';
import { loginProof, canonicalLogin } from './credencial.js?v=2';
import { renderDocument, verificationLink } from './documento.js?v=2';

const $ = id => document.getElementById(id);
const state = { token: '', user: null, data: {}, page: 'inicio', filter: '', detail: '', operation: null };
const roleNames = { ACCESOS: 'Administración de accesos', RH: 'Recursos Humanos', ADMINISTRACION: 'Dirección de Administración' };
const states = ['Pendiente de revisión', 'Vigente', 'Concluido'];
const glyphs = {
  home: '<path d="M3 10l9-7 9 7v10H3zM9 20v-7h6v7"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a5 5 0 015-5h4a5 5 0 015 5v2M16 5a3 3 0 010 6m3 3a4 4 0 013 4v2"/>',
  org: '<rect x="8" y="3" width="8" height="5" rx="1"/><path d="M12 8v4m-7 4v-4h14v4"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/>',
  file: '<path d="M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',
  folder: '<path d="M3 5h7l2 3h9v12H3zM3 12h18"/>',
  learning: '<path d="M2 9l10-5 10 5-10 5zM6 11v5c4 4 8 4 12 0v-5m4-2v7"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="M8 14l-2 8 6-3 6 3-2-8"/>',
  shield: '<path d="M12 2l8 3v6a11 11 0 01-8 11 11 11 0 01-8-11V5zM8 12l3 3 5-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M6 18L18 6"/>',
  add: '<path d="M12 4v16M4 12h16"/>',
  left: '<path d="M10 5l-7 7 7 7M3 12h18"/>'
};

const modules = {
  inicio: { title: 'Inicio', icon: 'home' },
  personas: { title: 'Personas y legajos', single: 'persona', icon: 'people', intro: 'Consulta los legajos y las responsabilidades de cada persona.' },
  cargos: { title: 'Organización y cargos', single: 'cargo', icon: 'org', intro: 'Administra los cargos por unidad orgánica y nivel.' },
  vinculos: { title: 'Vinculaciones', single: 'vinculación', icon: 'file', intro: 'Registra el título, su vigencia y el documento de sustento.' },
  responsabilidades: { title: 'Responsabilidades', single: 'responsabilidad', icon: 'clock', intro: 'Controla el ejercicio de cargos y las fechas de vencimiento.' },
  actuaciones: { title: 'Movimientos', single: 'actuación', icon: 'folder', intro: 'Da seguimiento a incorporaciones, renovaciones, ceses y entregas.' },
  formacion: { title: 'Trayectoria y formación', single: 'evidencia', icon: 'learning', intro: 'Registra formación, aportes y evaluaciones con su respaldo.' },
  constancias: { title: 'Solicitudes de constancia', single: 'solicitud', icon: 'award', intro: 'Registra el periodo solicitado y la referencia de cierre.' },
  documentos: { title: 'Constancias y certificados', icon: 'file', intro: 'Prepara y consulta documentos sustentados en el historial de cada legajo.' },
  usuarios: { title: 'Usuarios', single: 'usuario', icon: 'shield', intro: 'Crea cuentas individuales y administra sus perfiles y vigencia.' }
};
const routes = {
  RH: ['inicio', 'personas', 'cargos', 'vinculos', 'responsabilidades', 'actuaciones', 'formacion', 'constancias', 'documentos'],
  ADMINISTRACION: ['inicio', 'personas', 'cargos', 'responsabilidades', 'actuaciones'],
  ACCESOS: ['inicio', 'usuarios']
};
const rolesForSelect = Object.entries(roleNames);
const field = (key, label, type = 'text', required = true, options = []) => ({ key, label, type, required, options });
const note = field('nota', 'Observación', 'textarea', false);
const status = field('estado', 'Estado', 'select', true, states);
const person = field('personaId', 'Persona', 'personas');
const period = [field('inicio', 'Fecha de inicio', 'date'), field('fin', 'Fecha final', 'date', false)];
const reference = field('referencia', 'Referencia documental', 'text', false);
const forms = {
  personas: [field('nombre', 'Nombres y apellidos'), status, field('tipoId', 'Identificación', 'select', true, ['DNI', 'CE', 'Pasaporte', 'Otro']), field('numeroId', 'Número de identificación'), field('email', 'Correo', 'email', false), note],
  cargos: [field('nombre', 'Denominación del cargo'), field('codigo', 'Código'), field('unidad', 'Unidad orgánica'), field('nivel', 'Nivel', 'select', true, ['1', '2', '3', '4']), status, note],
  vinculos: [person, field('tipo', 'Modalidad', 'select', true, ['CPA', 'MC', 'LS', 'VS', 'PA', 'RL', 'PP', 'PR']), ...period, status, reference, note],
  responsabilidades: [person, field('cargoId', 'Cargo', 'cargos'), field('tipo', 'Condición de ejercicio', 'select', true, ['Nombramiento', 'Designación', 'Designación temporal', 'Encargatura', 'Asignación adicional']), field('vinculoId', 'Vinculación asociada', 'vinculos', false), ...period, status, reference, note],
  actuaciones: [person, field('tipo', 'Tipo de movimiento', 'select', true, ['Incorporación', 'Designación', 'Renovación', 'Rotación', 'Promoción', 'Renuncia', 'Cese', 'Entrega de cargo']), field('cargoId', 'Cargo', 'cargos', false), status, ...period, reference, note],
  formacion: [person, field('nombre', 'Denominación'), field('tipo', 'Tipo de evidencia', 'select', true, ['Formación', 'Aporte', 'Evaluación']), status, ...period, reference, note],
  constancias: [person, field('tipo', 'Tipo de constancia', 'select', true, ['Cargo vigente', 'Cargos desempeñados', 'Colaboración', 'Formación', 'Prácticas']), field('estado', 'Estado', 'select', true, states.filter(item => item !== 'Vigente')), ...period, reference, note],
  usuarios: [field('nombre', 'Nombre'), field('email', 'Correo', 'email'), field('rol', 'Perfil', 'select', true, rolesForSelect), field('activo', 'Acceso', 'select', true, [['true', 'Activo'], ['false', 'Desactivado']]), field('key', 'Clave de acceso', 'key', false)]
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
}

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
}

function records(kind) { return state.data[kind] || []; }
function nameOf(kind, id) { return records(kind).find(item => item.id === id)?.nombre || '—'; }
function personName(item) { return item.personaId ? nameOf('personas', item.personaId) : item.nombre; }
function dateLabel(value) { return value ? value.split('-').reverse().join('/') : '—'; }
function evidenceLink(url, label) {
  if (!url || !url.startsWith('https://altumlumen-design.github.io/Altum-Lumen-S.A.C./')) return escapeHtml(label);
  return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
}
function roleCanEdit() { return ['RH', 'ACCESOS'].includes(state.user.rol); }

function badge(statusText) {
  const tone = ['Vigente', 'Activo'].includes(statusText) ? 'live' : statusText.startsWith('Pendiente') ? 'pending' : '';
  return `<span class="status ${tone}">${escapeHtml(statusText)}</span>`;
}

async function request(action, body = {}) {
  if (!ENDPOINT) throw Error('El servicio privado de SIGTAC está pendiente de activación.');
  const result = await fetch(ENDPOINT, {
    method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify({ protocol: 'sigtac-v1', action, token: state.token, ...body }), signal: AbortSignal.timeout(35000)
  });
  if (!result.ok) throw Error('El servicio no respondió. Intente nuevamente.');
  const payload = await result.json().catch(() => { throw Error('El servicio no está disponible en este momento.'); });
  if (!payload.ok) {
    if (payload.code === 'SESSION' && action !== 'logout') returnToLogin(payload.error);
    throw Object.assign(Error(payload.error), { code: payload.code });
  }
  return payload.data;
}

function returnToLogin(message = '') {
  state.token = '';
  state.user = null;
  state.data = {};
  state.page = 'inicio';
  state.detail = '';
  state.operation = null;
  state.filter = '';
  sessionStorage.removeItem('sigtac-session');
  if ($('editor').open) $('editor').close();
  if ($('activation').open) $('activation').close();
  if ($('document-dialog').open) $('document-dialog').close();
  $('shell').hidden = true;
  $('content').replaceChildren();
  $('login').hidden = false;
  $('login-form').reset();
  $('login-message').textContent = message;
  $('login-form').elements.email.focus();
}

async function loadWorkspace() {
  const { user, data } = await request('workspace');
  state.user = user;
  state.data = data;
}

function renderNavigation() {
  $('user-name').textContent = state.user.nombre;
  $('user-role').textContent = roleNames[state.user.rol];
  $('navigation').innerHTML = routes[state.user.rol].map((key, index) => {
    const heading = index === 1 ? `<p class="nav-label">${state.user.rol === 'ACCESOS' ? 'Sistema' : 'Gestión'}</p>` : '';
    return `${heading}<button type="button" class="nav-item" data-page="${key}"${key === state.page ? ' aria-current="page"' : ''}>${icon(modules[key].icon)}${modules[key].title}</button>`;
  }).join('');
}

function header(title, subtitle, action = '') {
  return `<header class="page-header"><div><h1>${escapeHtml(title)}</h1><p class="muted">${escapeHtml(subtitle)}</p></div>${action}</header>`;
}

function panel(title, glyph, body) {
  return `<section class="panel"><header class="panel-head">${icon(glyph)}<h2>${escapeHtml(title)}</h2></header>${body}</section>`;
}

function empty(message) { return `<p class="empty">${escapeHtml(message)}</p>`; }
function table(headers, rows) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map(col => `<th scope="col">${col}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(data => `<td>${data}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function dashboard() {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Lima' });
  const limit = new Date(new Date(`${today}T12:00:00Z`).getTime() + 30 * 86400000).toISOString().slice(0, 10);
  const upcoming = records('responsabilidades').filter(row => row.estado === 'Vigente' && row.fin && row.fin <= limit).sort((a, b) => a.fin.localeCompare(b.fin));
  const metrics = state.user.rol === 'ACCESOS'
    ? [['usuarios', 'Usuarios activos', records('usuarios').filter(item => item.activo).length]]
    : [
        ['personas', 'Personas registradas', records('personas').length],
        ['cargos', 'Cargos vigentes', records('cargos').filter(item => item.estado === 'Vigente').length],
        ['actuaciones', 'Movimientos pendientes', records('actuaciones').filter(item => item.estado === states[0]).length],
        ['responsabilidades', 'Vencimientos por revisar', upcoming.length]
      ];
  const cards = metrics.map(([key, label, count]) => `<button class="metric" type="button" data-page="${key}">${icon(modules[key].icon)}<strong>${count}</strong><span>${label}</span></button>`).join('');
  const alerts = upcoming.length
    ? table(['Persona', 'Cargo', 'Vencimiento', ''], upcoming.slice(0, 8).map(row => [escapeHtml(personName(row)), escapeHtml(nameOf('cargos', row.cargoId)), dateLabel(row.fin), badge(row.fin < today ? 'Vencido' : 'Por vencer')]))
    : empty('No hay responsabilidades vencidas ni por vencer en los próximos 30 días.');
  return header('Inicio', roleNames[state.user.rol]) + `<div class="metrics">${cards}</div>` + (state.user.rol === 'ACCESOS' ? '' : panel('Vencimientos', 'clock', alerts));
}

function searchable(kind, row) {
  const extras = [personName(row), row.cargoId && nameOf('cargos', row.cargoId), row.rol && roleNames[row.rol]];
  const fields = ['nombre', 'unidad', 'tipo', 'codigo', 'numeroId', 'email', 'estado', 'referencia'];
  return [...extras, ...fields.map(key => row[key])].filter(Boolean).join(' ').toLocaleLowerCase('es');
}

function renderRows(kind) {
  const output = $('rows');
  const input = $('list-search').value.trim().toLocaleLowerCase('es');
  const statusFilter = $('list-status').value;
  const rows = records(kind).filter(row => (!input || searchable(kind, row).includes(input)) && (!statusFilter || (kind === 'usuarios' ? String(row.activo) : row.estado) === statusFilter));
  if (!rows.length) { output.innerHTML = empty(input || statusFilter ? 'No hay resultados para los filtros seleccionados.' : 'Aún no hay registros en este módulo.'); return; }
  const typeColumn = { personas: 'Identificación', cargos: 'Unidad orgánica', usuarios: 'Perfil' }[kind] || 'Tipo';
  const recordsTable = rows.map(row => {
    const descriptor = { personas: row.numeroId ? `${row.tipoId} ${row.numeroId}` : '—', cargos: row.unidad, usuarios: roleNames[row.rol] }[kind] || row.tipo;
    const label = row.nombre || personName(row);
    const detail = row.email || (row.personaId && row.nombre ? personName(row) : '');
    const action = kind === 'personas' ? `<button type="button" class="quiet" data-detail="${row.id}">Ver legajo</button>` : roleCanEdit() ? `<button type="button" class="quiet" data-edit="${row.id}">Editar</button>` : '';
    return [`<span class="name-cell">${escapeHtml(label)}</span>${detail ? `<div class="subline">${escapeHtml(detail)}</div>` : ''}`, escapeHtml(descriptor), badge(kind === 'usuarios' ? (row.activo ? 'Activo' : 'Desactivado') : row.estado), action];
  });
  output.innerHTML = table(['Registro', typeColumn, 'Estado', ''], recordsTable);
}

function listPage(kind) {
  const module = modules[kind];
  const action = roleCanEdit() ? `<button type="button" class="primary" data-new="true">${icon('add')} Registrar ${module.single}</button>` : '';
  const options = kind === 'usuarios' ? [['true', 'Activo'], ['false', 'Desactivado']] : states.map(value => [value, value]);
  return header(module.title, module.intro, action) + `<section class="panel"><div class="filters"><input id="list-search" type="search" autocomplete="off" aria-label="Buscar registros" placeholder="Buscar registro"><select id="list-status" aria-label="Filtrar por estado"><option value="">Todos los estados</option>${options.map(([value, title]) => `<option value="${escapeHtml(value)}">${escapeHtml(title)}</option>`).join('')}</select></div><div id="rows"></div></section>`;
}

function detailPage(id) {
  const data = records('personas').find(row => row.id === id);
  if (!data) return empty('El legajo ya no está disponible.');
  const identity = [['Estado', data.estado]];
  if (data.numeroId) identity.push(['Identificación', `${data.tipoId} ${data.numeroId}`]);
  if (data.email) identity.push(['Correo', data.email]);
  if (data.nota) identity.push(['Observación', data.nota]);
  const details = `<dl class="tab-detail">${identity.map(([name, value]) => `<div><dt>${escapeHtml(name)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`;
  const actions = `<button class="quiet" type="button" data-page="personas">${icon('left')} Volver</button>${roleCanEdit() ? ` <button class="primary" type="button" data-edit="${data.id}">Editar persona</button>` : ''}`;
  const related = Object.keys(state.data).filter(kind => modules[kind] && !['personas', 'cargos', 'documentos'].includes(kind)).map(kind => {
    const items = records(kind).filter(row => row.personaId === id);
    if (!items.length) return '';
    const includeEvidence = kind === 'responsabilidades' && state.user.rol === 'RH';
    const columns = ['Registro', 'Inicio', 'Fin', 'Estado'];
    if (includeEvidence) columns.push('Sustento');
    return panel(modules[kind].title, modules[kind].icon, table(columns, items.map(item => {
      const cells = [escapeHtml(item.cargoId ? nameOf('cargos', item.cargoId) : item.nombre || item.tipo), dateLabel(item.inicio), dateLabel(item.fin), badge(item.estado)];
      if (includeEvidence) cells.push(`${evidenceLink(item.fuente, item.referencia || '—')}${item.actoCese ? `<div class="subline">${evidenceLink(item.fuenteCese, item.actoCese)} · Cese efectivo ${dateLabel(item.ceseEfectivo)}</div>` : ''}`);
      return cells;
    })));
  }).join('');
  return header(data.nombre, 'Legajo institucional', `<div>${actions}</div>`) + panel('Datos del legajo', 'people', details) + related;
}

function render() {
  renderNavigation();
  $('login').hidden = true;
  $('shell').hidden = false;
  $('content').innerHTML = state.page === 'inicio' ? dashboard() : state.page === 'documentos' ? documentsPage() : state.detail ? detailPage(state.detail) : listPage(state.page);
  if (!['inicio', 'documentos'].includes(state.page) && !state.detail) {
    $('list-search').value = state.filter;
    renderRows(state.page);
  }
}

function navigate(key) {
  if (!routes[state.user.rol].includes(key)) return;
  state.page = key;
  state.detail = '';
  state.filter = '';
  $('sidebar').classList.remove('open');
  $('toggle-nav').setAttribute('aria-expanded', 'false');
  render();
  $('content').focus();
}

function selectOptions(item, record) {
  if (item.type === 'select') return item.options.map(option => Array.isArray(option) ? option : [option, option]);
  if (item.type === 'vinculos') return records('vinculos').filter(row => row.personaId === record.personaId).map(row => [row.id, `${row.tipo} · ${dateLabel(row.inicio)}`]);
  return records(item.type).map(row => [row.id, row.nombre]);
}

function renderField(item, record) {
  const val = record[item.key] ?? ({ estado: states[0], activo: true }[item.key] ?? '');
  const name = item.key;
  const required = item.required ? ' required' : '';
  if (item.type === 'key') {
    return `<label class="field wide" for="generated-key">${item.label}<span class="key-row"><input id="generated-key" name="key" autocomplete="off" readonly spellcheck="false" placeholder="${record.id ? 'Dejar vacío para conservar' : 'Genere una clave individual'}"><button class="quiet" type="button" id="generate-key">Generar</button><button class="quiet" type="button" id="copy-key" disabled>Copiar</button></span></label>`;
  }
  if (item.type === 'textarea') return `<label class="field wide">${item.label}<textarea name="${name}" maxlength="1200">${escapeHtml(val)}</textarea></label>`;
  if (['select', 'personas', 'cargos', 'vinculos'].includes(item.type)) {
    const options = selectOptions(item, record).map(([value, label]) => `<option value="${escapeHtml(value)}"${String(val) === value ? ' selected' : ''}>${escapeHtml(label)}</option>`).join('');
    return `<label class="field">${item.label}<select name="${name}"${required}><option value="">Seleccione</option>${options}</select></label>`;
  }
  return `<label class="field">${item.label}<input name="${name}" type="${item.type}" value="${escapeHtml(val)}"${required}${item.type === 'date' ? '' : ' maxlength="240"'}></label>`;
}

function editRecord(id) {
  const kind = state.page;
  if (!roleCanEdit() || !forms[kind]) return;
  const record = id ? records(kind).find(row => row.id === id) : {};
  if (!record) return;
  state.operation = { id: record.id, version: record.version, kind, last: null };
  $('editor-title').textContent = `${id ? 'Editar' : 'Registrar'} ${modules[kind].single}`;
  $('editor-fields').innerHTML = forms[kind].map(item => renderField(item, record)).join('');
  $('editor-message').textContent = '';
  $('editor').showModal();
}

function notify(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(notify.timeout);
  notify.timeout = setTimeout(() => { $('toast').hidden = true; }, 4300);
}

async function submitEditor(event) {
  event.preventDefault();
  const operation = state.operation;
  if (!operation) return;
  const button = event.currentTarget.querySelector('[type=submit]');
  const value = Object.fromEntries(new FormData(event.currentTarget));
  if (operation.kind === 'usuarios') {
    if (!operation.saved && !operation.id && !value.key) { $('editor-message').textContent = 'Genere y copie la clave individual antes de guardar.'; return; }
    value.activo = value.activo === 'true';
  }
  button.disabled = true;
  $('editor-message').textContent = '';
  const serialized = JSON.stringify(value);
  if (operation.last?.value !== serialized) operation.last = { value: serialized, id: crypto.randomUUID() };
  try {
    if (!operation.saved) {
      await request(operation.kind === 'usuarios' ? 'saveUser' : 'save', {
        kind: operation.kind, id: operation.id, version: operation.version, requestId: operation.last.id, value
      });
      operation.saved = true;
      for (const input of $('editor-fields').querySelectorAll('input,select,textarea,button')) input.disabled = true;
    }
    await loadWorkspace();
    $('editor').close();
    render();
    notify('Registro guardado.');
  } catch (error) {
    $('editor-message').textContent = operation.saved
      ? 'El registro se guardó. Pulsa Guardar nuevamente para actualizar la vista.'
      : error.message;
  } finally { button.disabled = false; }
}

function delegate(event) {
  const button = event.target.closest('button');
  if (!button) return;
  const { page, detail, edit, new: create } = button.dataset;
  if (page) navigate(page);
  if (detail) { state.detail = detail; render(); $('content').focus(); }
  if (edit || create) editRecord(edit);
  if (button.dataset.documentDraft) openIssuedDocument('', button.dataset.documentDraft);
  if (button.dataset.documentId) openIssuedDocument(button.dataset.documentId, '');
}

let documentDraft;

function documentsPage() {
  const assignments = records('responsabilidades').filter(row => row.referencia && row.estado !== states[0]);
  const items = records('documentos');
  const lists = assignments.length ? table(['Persona', 'Cargo', 'Periodo', 'Preparar'], assignments.map(row => [escapeHtml(personName(row)), escapeHtml(nameOf('cargos', row.cargoId)), `${dateLabel(row.inicio)} · ${dateLabel(row.fin)}`, `<button type="button" class="quiet" data-document-draft="${row.id}">${row.estado === 'Concluido' ? 'Certificado' : 'Constancia'}</button>`])) : empty('Agrega una asignación sustentada para preparar un documento.');
  const issued = items.length ? table(['Documento', 'Titular', 'Fecha', ''], items.slice().reverse().map(row => [escapeHtml(row.number), escapeHtml(row.persona), dateLabel(row.date), `<button type="button" class="quiet" data-document-id="${row.id}">Ver documento</button>`])) : empty('Aún no se han registrado emisiones.');
  return header(modules.documentos.title, modules.documentos.intro) + panel('Preparar documento', 'file', lists) + panel('Emitidos', 'award', issued);
}

function openIssuedDocument(id, assignmentId) {
  const record = id ? records('documentos').find(row => row.id === id) : null;
  const assignment = assignmentId ? records('responsabilidades').find(row => row.id === assignmentId) : null;
  if (!record && !assignment) return;
  const kind = assignment?.estado === 'Concluido' ? 'CERTIFICADO' : 'CONSTANCIA';
  const preview = record || {
    kind, date: new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Lima' }),
    persona: personName(assignment), cargo: nameOf('cargos', assignment.cargoId),
    unidad: records('cargos').find(row => row.id === assignment.cargoId)?.unidad,
    inicio: assignment.inicio, fin: kind === 'CERTIFICADO' ? assignment.fin : '', referencia: assignment.referencia, actoCese: assignment.actoCese
  };
  documentDraft = assignment && { assignmentId, kind, requestId: crypto.randomUUID() };
  $('document-message').textContent = '';
  $('document-dialog-title').textContent = record ? 'Documento emitido' : 'Revisar antes de emitir';
  $('document-view').replaceChildren(renderDocument(preview));
  $('document-actions').innerHTML = record
    ? `<a class="quiet" href="${escapeHtml(verificationLink(record.code))}" target="_blank" rel="noopener noreferrer">Verificar</a><button type="button" class="primary" id="print-document">Imprimir o guardar PDF</button>`
    : '<button type="button" class="primary" id="issue-document">Emitir documento</button>';
  if (!$('document-dialog').open) $('document-dialog').showModal();
  $('document-view').scrollTop = 0;
  $('close-document').focus({ preventScroll: true });
}

$('close-document').addEventListener('click', () => $('document-dialog').close());
$('document-actions').addEventListener('click', async event => {
  if (event.target.id === 'print-document') window.print();
  if (event.target.id !== 'issue-document' || !documentDraft) return;
  event.target.disabled = true;
  try {
    const record = await request('issueDocument', documentDraft);
    const list = records('documentos');
    state.data.documentos = list.filter(row => row.id !== record.id).concat(record);
    render();
    openIssuedDocument(record.id, '');
  } catch (error) { $('document-message').textContent = error.message; }
  finally { event.target.disabled = false; }
});

$('toggle-nav').innerHTML = icon('menu');
$('close-editor').innerHTML = icon('close');
$('toggle-nav').addEventListener('click', () => {
  $('toggle-nav').setAttribute('aria-expanded', String($('sidebar').classList.toggle('open')));
});
$('navigation').addEventListener('click', delegate);
$('content').addEventListener('click', delegate);
$('content').addEventListener('input', event => {
  if (!['list-search', 'list-status'].includes(event.target.id)) return;
  state.filter = $('list-search').value;
  renderRows(state.page);
});
for (const id of ['close-editor', 'cancel-editor']) $(id).addEventListener('click', () => $('editor').close());
$('editor').addEventListener('close', () => { $('editor-fields').replaceChildren(); state.operation = null; });
$('editor-form').addEventListener('submit', submitEditor);
$('editor-fields').addEventListener('change', event => {
  if (event.target.name !== 'personaId' || state.operation?.kind !== 'responsabilidades') return;
  const fieldSelect = $('editor-form').elements.vinculoId;
  fieldSelect.replaceChildren(new Option('Seleccione', ''), ...selectOptions({ type: 'vinculos' }, { personaId: event.target.value }).map(([id, label]) => new Option(label, id)));
});
$('editor-fields').addEventListener('click', async event => {
  if (event.target.id === 'generate-key') {
    $('generated-key').value = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    $('copy-key').disabled = false;
  }
  if (event.target.id === 'copy-key') {
    try { await navigator.clipboard.writeText($('generated-key').value); notify('Clave copiada. Compártela de forma privada.'); }
    catch { $('generated-key').select(); $('editor-message').textContent = 'Copie la clave seleccionada.'; }
  }
});
$('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button');
  const { email, key, activation } = Object.fromEntries(new FormData(event.currentTarget));
  button.disabled = true;
  $('login-message').textContent = '';
  try {
    const account = canonicalLogin(email);
    const result = await request('login', { email: account, key: await loginProof(account, key, activation.trim()) });
    state.token = result.token;
    if (result.user.temporal) {
      state.activationAccount = account;
      $('login-form').reset();
      $('activation-form').reset();
      $('activation-message').textContent = '';
      $('activation').showModal();
      return;
    }
    await loadWorkspace();
    sessionStorage.setItem('sigtac-session', state.token);
    $('login-form').reset();
    render();
    $('content').focus();
  } catch (error) { $('login-message').textContent = error.message; }
  finally { button.disabled = false; }
});
$('cancel-activation').addEventListener('click', () => returnToLogin());
$('activation').addEventListener('cancel', event => { event.preventDefault(); returnToLogin(); });
$('activation-form').addEventListener('submit', async event => {
  event.preventDefault();
  const { key, repeat } = Object.fromEntries(new FormData(event.currentTarget));
  const button = event.submitter;
  if (key !== repeat || key.length < 14) { $('activation-message').textContent = 'Verifica que ambas claves coincidan y tengan al menos 14 caracteres.'; return; }
  button.disabled = true;
  try {
    const proof = await loginProof(state.activationAccount, key);
    await request('changeOwnKey', { key: proof });
    state.activationAccount = '';
    returnToLogin('Cuenta activada. Ingresa con tu nueva clave personal.');
  } catch (error) { $('activation-message').textContent = error.message; }
  finally { button.disabled = false; }
});
$('logout').addEventListener('click', () => {
  const pending = request('logout');
  returnToLogin();
  pending.catch(() => {});
});

async function initialize() {
  if (!ENDPOINT) { $('login-message').textContent = 'La conexión con el servicio privado está pendiente de activación.'; return; }
  const saved = sessionStorage.getItem('sigtac-session');
  if (!saved) return;
  state.token = saved;
  const button = $('login-form').querySelector('button');
  button.disabled = true;
  try { await loadWorkspace(); render(); } catch (error) { returnToLogin(error.message); }
  finally { button.disabled = false; }
}

initialize();
