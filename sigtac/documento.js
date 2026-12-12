const officialVerifier = 'https://altumlumen-design.github.io/Altum-Lumen-S.A.C./verificacion.html';

export function verificationLink(code) {
  const url = new URL(officialVerifier);
  url.searchParams.set('codigo', code);
  return url.href;
}

function labelDate(date) {
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
}

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function picture(name, className, alt = '') {
  const image = element('img', className);
  image.src = new URL(name, import.meta.url).href;
  image.alt = alt;
  return image;
}

function qrCode(url) {
  if (typeof globalThis.qrcode !== 'function') return null;
  const qr = globalThis.qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const size = qr.getModuleCount();
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `-4 -4 ${size + 8} ${size + 8}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR de verificación');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const squares = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) squares.push(`M${col} ${row}h1v1h-1z`);
    }
  }
  path.setAttribute('d', squares.join(''));
  svg.append(path);
  return svg;
}

export function renderDocument(record) {
  const paper = element('article', 'sigtac-paper');
  const head = element('header', 'paper-head');
  head.append(picture('./membrete-logo.png', 'paper-logo', 'ALTUM LUMEN S.A.C.'), element('strong', '', 'SUBDIRECCIÓN DE RECURSOS HUMANOS'));
  paper.append(head, picture('./membrete-franja.png', 'paper-stripe'), element('div', 'paper-corner'));
  const body = element('section', 'paper-body');
  body.append(element('p', 'paper-date', `Lima, ${labelDate(record.date)}`), element('h1', '', record.number || record.kind));
  const detail = element('dl', 'paper-data');
  for (const [title, value] of [['Titular', record.persona], ['Cargo', record.cargo], ['Unidad orgánica', record.unidad], ['Referencia', record.referencia]]) {
    detail.append(element('dt', '', title), element('dd', '', value));
  }
  if (record.actoCese) detail.append(element('dt', '', 'Acto de conclusión'), element('dd', '', record.actoCese));
  body.append(detail);
  const start = labelDate(record.inicio);
  const paragraph = record.kind === 'CERTIFICADO'
    ? `Se certifica que ${record.persona} desempeñó el cargo de ${record.cargo} en ${record.unidad}, desde el ${start} hasta el ${labelDate(record.fin)}, según los antecedentes de su legajo institucional.`
    : `Se deja constancia de que ${record.persona} ejerce el cargo de ${record.cargo} en ${record.unidad}, desde el ${start}. Al ${labelDate(record.date)}, la asignación consta en curso en su legajo institucional.`;
  body.append(element('p', 'paper-paragraph', paragraph), element('p', 'paper-paragraph', 'Se expide el presente documento para los fines que correspondan.'), element('p', 'paper-paragraph', 'Atentamente,'));
  const signature = element('div', 'paper-signature');
  signature.append(element('p', '', record.responsable || 'Responsable de la emisión'), element('p', '', 'SUBDIRECCIÓN DE RECURSOS HUMANOS'));
  body.append(signature);
  paper.append(body);
  const footer = element('footer', 'paper-footer');
  if (record.code) {
    const verify = element('div', 'paper-verify');
    const url = verificationLink(record.code);
    const qr = qrCode(url);
    if (qr) verify.append(qr);
    const box = element('div');
    const link = element('a', '', 'Verificar documento');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    box.append(element('p', '', 'Documento emitido por ALTUM LUMEN S.A.C. Consulta su estado en el verificador institucional.'), link, element('p', 'paper-code', record.code));
    verify.append(box);
    footer.append(verify);
  } else {
    footer.append(element('p', 'paper-draft', 'Vista previa · Pendiente de emisión'));
  }
  footer.append(element('div', 'paper-rule'), element('p', 'paper-page', 'Página 1 de 1'));
  paper.append(footer);
  return paper;
}
