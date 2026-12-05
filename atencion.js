'use strict';
const endpoint='https://script.google.com/macros/s/AKfycbxmkUxD9CrJQ4WkEPQnCFfu9x32HiJZOAZMKSkEcs9S9lFB3xSdRE8AzSJhbGC3mhVl/exec';
const limit=20*1024*1024;
const page=document.body.dataset.page;
const portal=document.body.dataset.portal||'';
const centerPortal=portal==='centro-formacion',studioPortal=portal==='estudio-juridico';
const params=new URLSearchParams(location.search);
const legalIntake=page==='mesa'&&(studioPortal||params.get('canal')==='estudio-juridico');
const legalEmbedded=legalIntake&&params.get('vista')==='integrada';
if(legalIntake&&!studioPortal){
  document.body.dataset.canal='estudio-juridico';
  if(legalEmbedded)document.body.dataset.vista='integrada';
  document.title='Solicitudes | Estudio Jurídico ALTUM Abogados y Asociados';
  document.querySelector('.heading h1').textContent='Solicitudes al Estudio Jurídico';
  document.querySelector('.heading .intro').textContent='Registra una consulta o solicita una sesión virtual para que podamos entender tu caso. La Mesa de Partes emitirá el acuse para que puedas seguir tu expediente.';
  document.querySelector('.guide ul').innerHTML='<li>Describe en pocas líneas qué necesitas resolver.</li><li>Indica la fecha de un plazo próximo, si lo conoces.</li><li>Conserva el acuse para dar seguimiento.</li>';
  const back=document.querySelector('.site-header .return');
  back.href='../ALTUM.Abogados-Asociados/';
  back.textContent='Volver al estudio';
}
if(studioPortal&&legalEmbedded)document.body.dataset.vista='integrada';
const app=document.querySelector('#app');
const field=(name,label,attributes='required')=>`<label>${label}<input name="${name}" ${attributes}></label>`;
const select=(name,label,options)=>`<label>${label}<select name="${name}" required>${options.map(([value,text])=>`<option value="${value}">${text}</option>`).join('')}</select></label>`;
const captcha=`<div class="captcha"><label><span id="question" aria-live="polite">Comprobación de seguridad</span><input name="answer" inputmode="numeric" pattern="[0-9]{1,2}" required autocomplete="off"></label><button type="button" id="refresh" class="secondary">Actualizar comprobación</button></div>`;
const message='<p id="message" role="status" aria-live="polite"></p>';
const docs=['Carta','Solicitud','Oficio','Informe','Escrito','Otro'];
const claimForm=page==='libro';
const procedure=claimForm?'reclamo o queja':'trámite';
const person=`<fieldset><legend>${claimForm?'Identificación del consumidor':'Datos de quien presenta'}</legend><div class="grid">
${select('person','¿Quién presenta '+(claimForm?'la reclamación?':'el trámite?'),[['','Selecciona una opción'],['natural','Persona natural'],['juridica','Persona jurídica (empresa u organización)']])}
${field('name','<span id="name-label">Nombres y apellidos</span>','maxlength="160" required autocomplete="name"')}
<div class="wide grid" id="company" hidden>${field('company','Razón social','maxlength="180" autocomplete="organization"')}${field('ruc','RUC','inputmode="numeric" pattern="[0-9]{11}" maxlength="11"')}</div>
${select('idType','Documento de identidad',[['DNI','DNI'],['CE','Carné de extranjería'],['Pasaporte','Pasaporte']])}
${field('idNumber','Número de identificación','maxlength="20" required')}
${field('address','Dirección','maxlength="240" required autocomplete="street-address"')}
${field('phone','Teléfono','type="tel" maxlength="30" required autocomplete="tel"')}
${claimForm?field('representative','Padre, madre o representante (si corresponde)','maxlength="160"'):''}
</div><div class="grid email-fields">
${field('email','Correo electrónico','type="email" maxlength="180" required autocomplete="email" autocapitalize="none" spellcheck="false" aria-describedby="email-use"')}
${field('confirmEmail','Confirma el correo electrónico','type="email" maxlength="180" required autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="email-use"')}
</div><p class="support" id="email-use">Consigna un correo al que tengas acceso. ${claimForm?'Al final del formulario elige cómo recibir la respuesta.':'Al final del formulario autoriza las notificaciones a ese correo.'}</p></fieldset>`;
const intake=`<fieldset><legend>Datos del documento</legend><div class="grid">
${select('docType','Tipo de documento',docs.map(v=>[v,v]))}
${field('number','Número del documento (si corresponde)','maxlength="80"')}
<div id="other" hidden>${field('other','Especifica el tipo de documento','maxlength="80"')}</div>
${field('addressee','Persona u oficina a quien diriges el documento (opcional)','maxlength="120" aria-describedby="intake-office"')}
</div><p class="support" id="intake-office">${centerPortal?'Si conoces el área del Centro de Formación, puedes indicarla aquí.':'La Oficina de Trámite Documentario y Atención al Cliente deriva el documento a quien corresponda.'}</p>
${field('subject','Asunto',studioPortal?'maxlength="255" required':'maxlength="300" required')}
<label>Detalle <textarea name="detail" maxlength="3750" required></textarea></label></fieldset>`;
const legalOptions=`<div class="grid">
${select('legalType','¿Qué necesitas?',[['Consulta jurídica','Consulta jurídica'],['Solicitud de sesión virtual','Solicitar una sesión virtual'],['Evaluación de un asunto','Evaluación de un asunto'],['Presentación de documentos','Presentación de documentos']])}
${field('deadline','Próximo plazo (opcional)','type="date"')}</div>`;
const legalRequest=`<fieldset><legend>Tu solicitud</legend>${legalOptions}${field('subject','Asunto','maxlength="160" required')}
<label>Cuéntanos brevemente qué ocurrió y qué necesitas resolver<textarea name="detail" maxlength="3000" required></textarea></label></fieldset>`;
const claim=`<fieldset><legend>Producto o servicio</legend><div class="grid">
${select('productType','Tipo',[['','Selecciona una opción'],['Producto','Producto'],['Servicio','Servicio'],['No aplica','No aplica']])}
${field('amount','Monto reclamado en soles (opcional)','inputmode="decimal" maxlength="16" pattern="[0-9]+([.,][0-9]{1,2})?"')}
${field('product','Descripción del producto o servicio','maxlength="220" required')}
</div></fieldset>
<fieldset><legend>Detalle y pedido</legend>
${select('claimType','¿Qué deseas registrar?',[['','Selecciona una opción'],['Reclamo','Reclamo'],['Queja','Queja']])}
${field('subject','Asunto','maxlength="300" required')}
<label>Describe lo ocurrido <textarea name="detail" maxlength="2300" required></textarea></label>
<label>¿Qué solución solicitas? <textarea name="request" maxlength="950" required></textarea></label></fieldset>`;
const permissions=`<fieldset class="permissions"><legend>Datos personales y notificaciones</legend>
<p>ALTUM LUMEN S.A.C. utilizará los datos y documentos que proporciones para registrar, atender y dar seguimiento a este ${procedure}. Consulta la <a href="${studioPortal?'../Altum-Lumen-S.A.C./privacidad.html':'privacidad.html'}" target="_blank" rel="noopener">Política de privacidad</a>.</p>
<label class="check-option"><input type="checkbox" name="privacyConsent" value="si" required><span>Autorizo el tratamiento de mis datos personales para la gestión de este ${procedure}.</span></label>
${claimForm?`<div role="group" aria-labelledby="notification-help">
<p class="support" id="notification-help">Elige cómo deseas recibir la respuesta y las comunicaciones de tu reclamo o queja.</p>
<label class="check-option"><input type="radio" name="emailNotifications" value="si" required><span>Autorizo que me las envíen al correo electrónico consignado.</span></label>
<label class="check-option"><input type="radio" name="emailNotifications" value="no" required><span>Solicito recibirlas por carta en el domicilio consignado.</span></label>
</div>`:`<label class="check-option"><input type="checkbox" name="emailNotifications" value="si" required aria-describedby="notification-help"><span>Autorizo que me envíen la respuesta y las futuras comunicaciones de este trámite al correo electrónico consignado.</span></label>
<p class="support" id="notification-help">Marca esta autorización para registrar el expediente.</p>`}</fieldset>`;
app.innerHTML=page==='consulta'?`<form id="form"><div class="grid">
${field('expediente','Número de expediente','placeholder="EXP-2026-000001" maxlength="32" required autocomplete="off"')}
<div class="password-row">${field('password','Contraseña de consulta','type="password" maxlength="48" required autocomplete="off" autocapitalize="none" spellcheck="false"')}<button type="button" class="secondary" id="toggle-password" aria-label="Mostrar contraseña de consulta" aria-pressed="false">Mostrar</button></div>
</div><p></p>${captcha}${message}<button id="send">Consultar</button></form><section class="panel" id="result" hidden tabindex="-1"></section>`:
`<form id="form" class="intake-form" aria-labelledby="form-title" autocomplete="off">
<div class="form-heading"><h2 id="form-title">${legalIntake?'Registrar solicitud':claimForm?'Hoja de Reclamación':'Presentación de documentos'}</h2><p>Completa los campos. Los opcionales están indicados.</p></div>
${person}${studioPortal&&legalIntake?`<fieldset><legend>Motivo de contacto</legend>${legalOptions}</fieldset>${intake}`:legalIntake?legalRequest:claimForm?claim:intake}
<fieldset><legend>Documentos adjuntos</legend>
${page==='mesa'&&!legalIntake?'<label id="legacy-principal">Documento principal (PDF obligatorio) <small>Un archivo de hasta 20 MB.</small><input id="principal" type="file" accept=".pdf,application/pdf" required></label>':''}
<label>Copias y anexos (PDF opcionales) <small>Hasta 20 MB en conjunto. Puedes agregarlos uno por uno.</small><input id="annex" type="file" accept=".pdf,application/pdf" multiple></label>
<p id="attachment-feedback" role="status"></p>
<ol id="files" aria-label="Documentos que se enviarán"></ol></fieldset>
${permissions}
<div class="form-submit"><div id="submission-captcha">${captcha}</div>${message}
<fieldset id="signing-step" class="signing-step" hidden><legend>${claimForm?'Revisa y confirma la Hoja de Reclamación':'Firma el Formulario Único de Trámite'}</legend>
<p class="support" id="signing-instructions">${claimForm?'Comprueba los datos de la hoja y confirma su contenido para enviarla.':'Descarga o imprime el FUT con tus datos. Luego carga ese mismo formulario firmado.'}</p>
<button type="button" id="prepare-form" class="secondary">${claimForm?'Preparar y revisar la hoja':'Generar FUT'}</button>
<div id="form-ready" hidden><div class="actions form-preview-actions"><a id="view-form" class="secondary button" target="_blank" rel="noopener">Abrir para revisar o imprimir</a><a id="download-form" class="secondary button">Descargar PDF</a><button type="button" class="secondary" id="regenerate-form">Volver a generar</button></div>
${claimForm?'':'<label>FUT firmado en PDF <small>Hasta 20 MB.</small><input id="signed-form" type="file" accept=".pdf,application/pdf"></label><p id="signed-file-status" role="status"></p><a id="view-signed" class="attention-file-link" target="_blank" rel="noopener" hidden>Revisar el PDF cargado</a>'}
<label class="check-option"><input type="checkbox" name="formConformity"><span>${claimForm?'Confirmo que he revisado la Hoja de Reclamación y estoy conforme con su contenido.':'Declaro que el FUT cargado corresponde a esta solicitud y contiene mi firma.'}</span></label></div></fieldset>
<button id="send">${claimForm?'Registrar reclamo o queja':'Registrar expediente'}</button></div></form>
<section class="panel" id="result" hidden tabindex="-1"></section>`;
const form=document.querySelector('#form'),send=document.querySelector('#send'),result=document.querySelector('#result'),feedback=document.querySelector('#message');
const refreshButton=document.querySelector('#refresh');
if(legalIntake){
  form.elements.person.value='natural';
  if(params.get('solicitud')==='virtual')form.elements.legalType.value='Solicitud de sesión virtual';
  const topic=[...(params.get('tema')||'').trim()].slice(0,140).join('');
  if(topic)form.elements.subject.value=topic;
}
if(legalEmbedded&&window.parent!==window){
  new ResizeObserver(()=>{
    const height=Math.ceil(document.body.getBoundingClientRect().height);
    window.parent.postMessage({type:'altum:legal-intake-height',height},location.origin);
  }).observe(document.body);
}
let challenge,annexes=[],operation;
let busy=false,challengePending=false;
let signingEnabled=false,configPending=page!=='consulta',preparedForm,signedUrl='';
const signingStep=document.querySelector('#signing-step'),prepareButton=document.querySelector('#prepare-form');
const signedForm=document.querySelector('#signed-form'),viewSigned=document.querySelector('#view-signed');
const formControls=()=>[...form.querySelectorAll('input, select, textarea, button')].filter(control=>control!==send&&control!==refreshButton);
function status(text,error=false){feedback.textContent=text;feedback.classList.toggle('error',error);}
function updateSubmission(){
  const ready=preparedForm&&form.elements.formConformity.checked&&(claimForm||signedForm.files[0]);
  send.disabled=configPending||busy||(!operation?.commitPending&&(signingEnabled?!ready:!challenge));
  if(prepareButton)prepareButton.disabled=configPending||busy||!challenge||Boolean(preparedForm);
}

function clearPreparedForm(){
  if(!preparedForm)return;
  URL.revokeObjectURL(preparedForm.url);
  if(signedUrl){URL.revokeObjectURL(signedUrl);signedUrl='';}
  preparedForm=undefined;
  operation=null;
  if(signedForm){signedForm.value='';document.querySelector('#signed-file-status').textContent='';viewSigned.hidden=true;viewSigned.removeAttribute('href');}
  form.elements.formConformity.checked=false;
  document.querySelector('#form-ready').hidden=true;
  document.querySelector('#submission-captcha').hidden=false;
  form.elements.answer.disabled=false;
  status('Vuelve a generar el formulario con los datos actuales.');
  if(!busy)refresh().catch(error=>status(error.message,true));
}

async function prepareForm(){
  if(busy||!signingEnabled||!challenge||!form.reportValidity())return;
  const fields=Object.fromEntries(new FormData(form));
  const auth={id:randomKey(),password:randomKey()};
  const data=submissionData(fields,fields.emailNotifications==='si'?'Correo electrónico':'Domicilio consignado');
  const manifest=annexes.map(file=>({name:file.name,size:file.size}));
  busy=true;updateSubmission();refreshButton.disabled=true;
  const enabled=formControls().filter(control=>!control.disabled);
  enabled.forEach(control=>{control.disabled=true;});
  try{
    status('Generando el PDF…');
    const documentData=await rpc('prepareForm',{...auth,challenge,answer:fields.answer,data,annexes:manifest});
    const bytes=Uint8Array.from(atob(documentData.base64),char=>char.charCodeAt(0));
    const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
    preparedForm={...auth,ticket:documentData.ticket,url,data,name:documentData.name};
    document.querySelector('#view-form').href=url;
    const link=document.querySelector('#download-form');link.href=url;link.download=documentData.name;
    document.querySelector('#form-ready').hidden=false;
    document.querySelector('#submission-captcha').hidden=true;
    status(claimForm?'Hoja preparada. Revisa el PDF y confirma su contenido.':'FUT preparado. Abre o descarga el PDF para firmarlo.');
  }catch(error){
    await refresh().catch(()=>{});
    status(error.message||'No se pudo preparar el formulario.',true);
  }finally{
    enabled.forEach(control=>{control.disabled=false;});
    form.elements.answer.disabled=Boolean(preparedForm);
    refreshButton.disabled=false;busy=false;updateSubmission();
  }
}
async function rpc(action,payload={}){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),120000);
  try{
    const response=await fetch(endpoint,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain'},body:JSON.stringify({protocol:'sgd-mpv-v1',action,portal,...payload}),signal:controller.signal});
    const body=await response.json().catch(()=>null);
    if(!body?.ok)throw Error(body?.error||'El servicio está temporalmente indisponible.');
    return body.data;
  }finally{clearTimeout(timeout);}
}
async function refresh(){
  if(challengePending)return;
  challengePending=true;
  refreshButton.disabled=true;
  send.disabled=true;
  challenge=null;
  form.elements.answer.value='';
  const question=document.querySelector('#question');
  question.textContent='Cargando comprobación…';
  try{
    const check=await rpc('challenge');
    challenge=check.token;
    question.textContent='¿Cuánto es '+check.question+'?';
  }catch(error){
    question.textContent='Actualiza la comprobación para continuar';
    throw error;
  }finally{
    challengePending=false;
    refreshButton.disabled=busy;
    updateSubmission();
  }
}
function randomKey(){return [...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();}
function fileBase64(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=()=>reject(Error('No se pudo leer '+file.name));
    reader.readAsDataURL(file);
  });
}
function element(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
function attachmentError(files,max){
  if(files.some(f=>f.size<8||f.size>limit||f.name.length>180||!/\.pdf$/i.test(f.name)))return 'Selecciona archivos PDF de hasta 20 MB con nombres de hasta 180 caracteres.';
  if(files.length>max)return 'Puedes agregar hasta '+max+' archivos en este campo.';
  if(files.reduce((sum,file)=>sum+file.size,0)>limit)return 'Las copias y los anexos juntos pueden pesar hasta 20 MB.';
  return '';
}
function attachmentStatus(text){
  document.querySelector('#attachment-feedback').textContent=text;
}
function filesList(){
  const list=document.querySelector('#files');
  const primary=document.querySelector('#principal')?.files[0];
  list.replaceChildren();
  if(primary)list.append(element('li','Principal · '+primary.name));
  annexes.forEach((file,i)=>{
    const li=element('li','Anexo '+(i+1)+' · '+file.name),button=element('button','Quitar');
    button.type='button';button.className='secondary';button.setAttribute('aria-label','Quitar '+file.name);
    button.addEventListener('click',()=>{annexes.splice(i,1);filesList();clearPreparedForm();updateSubmission();});
    li.append(button);list.append(li);
  });
}
if(page!=='consulta'){
  const {email,confirmEmail,productType,product}=form.elements;
  const matchEmail=()=>{
    const mismatch=confirmEmail.value&&email.value.trim().toLowerCase()!==confirmEmail.value.trim().toLowerCase();
    confirmEmail.setCustomValidity(mismatch?'Los correos electrónicos deben coincidir.':'');
  };
  email.addEventListener('input',matchEmail);
  confirmEmail.addEventListener('input',matchEmail);
  if(claimForm){
    const showProduct=()=>{
      const noProduct=Array.from(productType.options).find(option=>option.value==='No aplica');
      noProduct.disabled=form.elements.claimType.value!=='Queja';
      if(noProduct.disabled&&productType.value==='No aplica')productType.value='';
      const applicable=productType.value!=='No aplica';
      product.required=applicable;
      product.disabled=!applicable;
      product.closest('label').hidden=!applicable;
    };
    productType.addEventListener('change',showProduct);
    form.elements.claimType.addEventListener('change',showProduct);
    showProduct();
  }
  const synchronize=()=>{
    const company=form.elements.person.value==='juridica';
    document.querySelector('#company').hidden=!company;
    document.querySelector('#name-label').textContent=company?'Nombres y apellidos del representante':'Nombres y apellidos';
    const dni=form.elements.idType.value==='DNI';
    form.elements.idNumber.inputMode=dni?'numeric':'text';
    form.elements.idNumber.pattern=dni?'[0-9]{8}':'[A-Za-z0-9\\-]{4,20}';
    form.elements.idNumber.maxLength=dni?8:20;
    for(const name of ['company','ruc']){form.elements[name].required=company;form.elements[name].disabled=!company;}
    if(page==='mesa'&&form.elements.docType){
      const other=form.elements.docType.value==='Otro';
      document.querySelector('#other').hidden=!other;
      form.elements.other.required=other;form.elements.other.disabled=!other;
    }
  };
  form.elements.person.addEventListener('change',synchronize);
  form.elements.idType.addEventListener('change',synchronize);
  form.elements.docType?.addEventListener('change',synchronize);
  synchronize();
  document.querySelector('#principal')?.addEventListener('change',e=>{
    const file=e.target.files[0],error=file?attachmentError([file],1):'';
    if(error)e.target.value='';
    filesList();
    attachmentStatus(error);
  });
  document.querySelector('#annex').addEventListener('change',e=>{
    const next=[...annexes,...e.target.files],error=attachmentError(next,page==='mesa'?29:30);
    e.target.value='';
    attachmentStatus(error);
    if(error)return;
    annexes=next;
    filesList();
    clearPreparedForm();updateSubmission();
  });
  prepareButton.addEventListener('click',prepareForm);
  document.querySelector('#regenerate-form').addEventListener('click',()=>{clearPreparedForm();updateSubmission();});
  form.addEventListener('input',e=>{
    if(!signingEnabled)return;
    const input=e.target;
    if(input.matches('input:not([type=file]), select, textarea')&&!['formConformity','answer'].includes(input.name))clearPreparedForm();
    updateSubmission();
  });
  signedForm?.addEventListener('change',()=>{
    if(signedUrl){URL.revokeObjectURL(signedUrl);signedUrl='';}
    const file=signedForm.files[0],error=file?attachmentError([file],1):'';
    if(error)signedForm.value='';
    if(file&&!error){signedUrl=URL.createObjectURL(file);viewSigned.href=signedUrl;}
    viewSigned.hidden=!signedUrl;
    if(!signedUrl)viewSigned.removeAttribute('href');
    document.querySelector('#signed-file-status').textContent=error||(file?'PDF cargado · '+file.name:'');
    form.elements.formConformity.checked=false;
    updateSubmission();
  });
}else{
  const toggle=document.querySelector('#toggle-password');
  toggle.addEventListener('click',()=>{
    const input=form.elements.password,visible=input.type==='password';
    input.type=visible?'text':'password';
    toggle.textContent=visible?'Ocultar':'Mostrar';
    toggle.setAttribute('aria-label',visible?'Ocultar contraseña de consulta':'Mostrar contraseña de consulta');
    toggle.setAttribute('aria-pressed',String(visible));
  });
}
function presentTrack(data){
  result.replaceChildren(element('h2',data.expediente),element('p','Estado: '+data.status),element('p','Oficina: '+data.offices.join(' · ')));
  const list=element('ol','');
  for(const movement of data.events)list.append(element('li',[movement.status,movement.office,movement.date].filter(Boolean).join(' · ')));
  result.append(element('h3','Movimientos'),data.events.length?list:element('p','No hay movimientos registrados.'));
}
function receiptPdf(exp,password,date,url){
  const literal=s=>'('+String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,' ').replace(/[\\()]/g,c=>'\\'+c)+')';
  const text=(value,x,y,size=12,style='F1',color='0.08 0.22 0.32')=>
    color+' rg BT /'+style+' '+size+' Tf '+x+' '+y+' Td '+literal(value)+' Tj ET';
  const content=[
    '0.93 0.96 0.98 rg 36 412 523 394 re f',
    '0.07 0.25 0.35 rg 36 686 523 120 re f',
    text(centerPortal?'CENTRO DE FORMACION Y CAPACITACION PROFESIONAL':studioPortal?'ALTUM ABOGADOS & ASOCIADOS':'ALTUM LUMEN S.A.C.',62,773,11,'F2','1 1 1'),
    text('Acuse de ingreso',62,728,29,'F2','1 1 1'),
    text('EXPEDIENTE',62,653,10,'F2'),text(exp,62,628,20,'F2'),
    text('FECHA DE INGRESO',62,590,10,'F2'),text(date+' (Lima)',62,568,13),
    '0.86 0.92 0.96 rg 58 484 479 62 re f',
    text('CONTRASENA DE CONSULTA',72,524,10,'F2'),text(password,72,501,15,'F2'),
    text('Consultar expediente en el portal institucional',62,452,13,'F2','0.06 0.31 0.47'),
    '0.06 0.31 0.47 RG 62 449 m 353 449 l S',
    text('Conserva este acuse para revisar el estado de tu tramite.',62,431,10)
  ].join('\n')+'\n';
  const entries=[
    '<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 7 0 R >> >> /Contents 5 0 R /Annots [6 0 R] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length '+content.length+' >>\nstream\n'+content+'endstream',
    '<< /Type /Annot /Subtype /Link /Rect [60 443 360 468] /Border [0 0 0] /A << /S /URI /URI '+literal(url)+' >> >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'
  ];
  return pdfBlob(entries);
}
function pdfBlob(entries){
  let pdf='%PDF-1.4\n';
  const offsets=entries.map((entry,i)=>{const offset=pdf.length;pdf+=(i+1)+' 0 obj\n'+entry+'\nendobj\n';return offset;});
  const xref=pdf.length;
  const count=entries.length+1;
  pdf+='xref\n0 '+count+'\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+count+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return new Blob([pdf],{type:'application/pdf'});
}
function legalRequestPdf(fields){
  const hex=value=>[...value.normalize('NFC')].map(char=>{
    const code=char.codePointAt(0);
    return (code>=32&&code<=255?code:63).toString(16).padStart(2,'0');
  }).join('');
  const deadline=fields.deadline?fields.deadline.split('-').reverse().join('/'):'';
  const text=[fields.legalType,'Asunto: '+fields.subject,'Solicitante: '+fields.name];
  if(fields.company)text.push('Organización: '+fields.company);
  if(deadline)text.push('Próximo plazo indicado: '+deadline);
  text.push('','Detalle:',fields.detail);
  const lines=text.join('\n').split(/\r?\n/).flatMap(line=>line.match(/.{1,68}(?:\s|$)|.{1,68}/gu)||['']);
  const entries=['<< /Type /Catalog /Pages 2 0 R >>','',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  const pages=[];
  for(let offset=0;offset<lines.length;offset+=41){
    const pageId=entries.length+1,streamId=pageId+1;
    pages.push(pageId+' 0 R');
    const content=[
      'BT /F1 18 Tf 48 785 Td <'+hex('Solicitud al Estudio Jurídico ALTUM')+'> Tj ET',
      ...lines.slice(offset,offset+41).map((line,row)=>'BT /F1 11 Tf 48 '+(752-row*16)+' Td <'+hex(line.trim())+'> Tj ET')
    ].join('\n')+'\n';
    entries.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents '+streamId+' 0 R >>',
      '<< /Length '+content.length+' >>\nstream\n'+content+'endstream');
  }
  entries[1]='<< /Type /Pages /Kids ['+pages.join(' ')+'] /Count '+pages.length+' >>';
  return new File([pdfBlob(entries)],'Solicitud-al-Estudio-Juridico.pdf',{type:'application/pdf',lastModified:0});
}
function saveReceiptFile(file,name){
  const link=element('a','');
  link.download=name;
  link.href=URL.createObjectURL(file);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function receipt(data,password,files){
  const url=new URL('consultar-expediente.html',location.href).href;
  const formatted=password.match(/.{4}/g).join('-'),details=element('dl','');
  for(const [label,value] of [['Expediente',data.expediente],['Fecha de ingreso',data.date],['Contraseña de consulta',formatted]])details.append(element('dt',label),element('dd',value));
  if(data.simpleNumber)details.append(element('dt','Número interno'),element('dd',data.simpleNumber));
  if(data.complaintNumber)details.append(element('dt','Número de hoja'),element('dd',data.complaintNumber));
  details.append(element('dt','Medio indicado'),element('dd',operation.communications));
  const download=element('a','Descargar acuse en PDF');
  download.className='button';download.download='Acuse-'+data.expediente+'.pdf';
  download.href=URL.createObjectURL(receiptPdf(data.expediente,formatted,data.date,url));
  window.addEventListener('pagehide',event=>{if(!event.persisted)URL.revokeObjectURL(download.href);});
  const track=element('a','Consultar expediente');track.href=url;track.target='_blank';track.rel='noopener';
  const actions=element('div','');actions.className='actions';actions.append(download,track);
  result.replaceChildren(element('h2','Expediente ingresado'),details,actions);
  const complaintCopy=Boolean(data.complaintAvailable||(claimForm&&centerPortal));
  if(page==='mesa'||complaintCopy){
    if(data.fichaAvailable||complaintCopy){
      const auth={id:operation.id,password};
      const ficha=element('button',complaintCopy?'Descargar Hoja de Reclamación':'Descargar ficha de ingreso');
      ficha.type='button';
      const feedback=element('p','');
      feedback.setAttribute('role','status');
      feedback.hidden=true;
      ficha.onclick=async()=>{
        ficha.disabled=true;
        feedback.hidden=false;
        feedback.textContent='Preparando la descarga…';
        try{
          const copy=await rpc(complaintCopy?'complaintCopy':'fichaCopy',auth);
          const bytes=Uint8Array.from(atob(copy.base64),char=>char.charCodeAt(0));
          saveReceiptFile(new Blob([bytes],{type:'application/pdf'}),copy.name);
          feedback.hidden=true;
        }catch(error){feedback.textContent=error.message||'No se pudo descargar la ficha. Inténtalo de nuevo.';}
        finally{ficha.disabled=false;}
      };
      actions.prepend(ficha);
      result.append(feedback);
    }
    if(files.length){
      const list=element('ul','');
      files.forEach((file,index)=>{
        const item=element('li','');
        const link=element('a',file.name);
        link.href=URL.createObjectURL(file);
        link.download=file.name;
        window.addEventListener('pagehide',event=>{if(!event.persisted)URL.revokeObjectURL(link.href);});
        item.append(link,document.createTextNode(page==='mesa'&&index===0?' · Documento principal':' · Anexo'));
        list.append(item);
      });
      result.append(element('h3','Archivos presentados'),list);
    }
  }
  form.reset();annexes=[];operation=null;form.hidden=true;
  if(preparedForm){URL.revokeObjectURL(preparedForm.url);preparedForm=undefined;}
  if(signedUrl){URL.revokeObjectURL(signedUrl);signedUrl='';}
}
function submissionData(fields,communications){
  const {confirmEmail,privacyConsent,emailNotifications,productType,product,amount,representative,request,detail,legalType,deadline,formConformity,answer,...data}=fields;
  // El canal público del SGD conserva el pedido y las autorizaciones en el detalle del expediente.
  const parts=[];
  if(legalIntake){
    data.docType=data.docType||'Solicitud';
    data.addressee=data.addressee||'Subdirección de Servicios Legales';
    data.subject=legalType+' · '+fields.subject.trim();
    parts.push('Origen: Portal del Estudio Jurídico ALTUM Abogados y Asociados.');
    if(deadline)parts.push('Próximo plazo indicado: '+deadline.split('-').reverse().join('/')+'.');
  }
  if(signingEnabled||(claimForm&&centerPortal)){
    const description=[...parts,detail.trim()].join('\n\n');
    return {...data,detail:description,kind:page,channel:claimForm?'oficial':'',privacyConsent,emailNotifications,
      ...(claimForm?{productType,product:product||'',amount,representative,request}:{} )};
  }
  if(claimForm){
    parts.push('Bien o servicio: '+[productType,product?.trim()].filter(Boolean).join(' · '));
    if(amount)parts.push('Monto reclamado (S/): '+amount.trim());
    if(representative?.trim())parts.push('Padre, madre o representante: '+representative.trim());
  }
  parts.push('Detalle: '+detail.trim());
  if(claimForm)parts.push('Pedido: '+request.trim());
  parts.push('Autorización de tratamiento de datos para este trámite: '+(privacyConsent==='si'?'Sí.':'No.'),
    'Autoriza notificaciones por correo para este trámite: '+(emailNotifications==='si'?'Sí.':'No.'),
    'Medio indicado para las comunicaciones: '+communications+'.');
  return {...data,detail:parts.join('\n\n'),kind:page,channel:claimForm?'interno':''};
}
async function submit(e){
  e.preventDefault();
  if(busy||challengePending||configPending||(!operation?.commitPending&&(signingEnabled?(!preparedForm||!form.elements.formConformity.checked||(!claimForm&&!signedForm.files[0])):!challenge)))return;
  const fields=Object.fromEntries(new FormData(form)),proof={challenge,answer:fields.answer};
  delete fields.answer;
  busy=true;send.disabled=true;refreshButton.disabled=true;result.hidden=true;
  const enabled=formControls().filter(control=>!control.disabled);
  enabled.forEach(control=>{control.disabled=true;});
  try{
    if(operation?.commitPending){
      status('Confirmando el registro anterior…');
      const {id,password,files}=operation;
      receipt(await rpc('commit',{id,password}),password,files);
    }else if(page==='consulta'){
      status('Consultando expediente…');
      presentTrack(await rpc('track',{...proof,...fields}));
      form.elements.password.value='';
    }else{
      const selected=signingEnabled&&!claimForm?signedForm.files[0]:null;
      if(selected){
        const bytes=await crypto.subtle.digest('SHA-256',await selected.arrayBuffer());
        const fingerprint=[...new Uint8Array(bytes)].map(value=>value.toString(16).padStart(2,'0')).join('');
        if(fingerprint.toLowerCase()===preparedForm.ticket.sourceHash.toLowerCase())throw Error('Este es el PDF original. Firma el FUT y carga el archivo firmado.');
      }
      const main=signingEnabled?(selected?new File([selected],preparedForm.name.replace(/\.pdf$/,'-firmado.pdf'),{type:'application/pdf',lastModified:selected.lastModified}):null):
        legalIntake?legalRequestPdf(fields):document.querySelector('#principal')?.files[0];
      const files=main?[main,...annexes]:[...annexes];
      if(files.length>30||files.some(f=>f.size<8||f.size>limit||f.name.length>180||!/\.pdf$/i.test(f.name)))throw Error('Revisa que los adjuntos sean archivos PDF de hasta 20 MB.');
      if(annexes.reduce((sum,f)=>sum+f.size,0)>limit)throw Error('Los anexos juntos pueden pesar hasta 20 MB.');
      const manifest=files.map(f=>({name:f.name,size:f.size})),snapshot=JSON.stringify([fields,manifest,files.map(f=>f.lastModified)]);
      if(!operation||operation.snapshot!==snapshot){
        const communications=fields.emailNotifications==='si'?'Correo electrónico':'Domicilio consignado';
        if(signingEnabled&&operation)throw Error('La carga anterior usó otro archivo. Pulsa «Volver a generar» para preparar un nuevo formulario.');
        operation={snapshot,id:preparedForm?.id||randomKey(),password:preparedForm?.password||randomKey(),communications};
      }
      const {id,password}=operation,auth={id,password};
      status('Preparando ingreso…');
      const data=preparedForm?.data||submissionData(fields,operation.communications);
      const start=await rpc('begin',{...proof,...auth,data,files:manifest,...(signingEnabled?{ticket:preparedForm.ticket,conformity:fields.formConformity==='on'}:{})});
      if(start.state!=='REGISTRADO'){
        for(const [index,file] of files.entries()){
          if(start.files.includes(String(index)))continue;
          status('Cargando documento '+(index+1)+' de '+files.length+'…');
          await rpc('upload',{...auth,index,base64:await fileBase64(file)});
        }
      }
      status('Registrando expediente…');
      operation.files=files;
      operation.commitPending=true;
      receipt(await rpc('commit',auth),password,files);
    }
    status('');result.hidden=false;result.focus();
  }catch(error){status(error.message||'Inténtalo de nuevo.',true);}
  finally{
    if(operation?.commitPending){
      send.textContent='Confirmar registro';
      status('No se pudo confirmar el registro. Pulsa «Confirmar registro» para recuperar el mismo expediente.',true);
    }else{
      enabled.forEach(control=>{control.disabled=false;});
      if(!form.hidden&&!preparedForm)await refresh().catch(error=>{if(!feedback.textContent)status(error.message,true);});
      if(preparedForm)form.elements.answer.disabled=true;
    }
    busy=false;
    refreshButton.disabled=Boolean(operation?.commitPending);
    updateSubmission();
  }
}
form.addEventListener('submit',submit);
refreshButton.addEventListener('click',()=>{if(!busy&&!operation?.commitPending){if(configPending)start();else refresh().catch(error=>status(error.message,true));}});
async function start(){
  send.disabled=true;
  try{
    if(page!=='consulta'){
      const settings=await rpc('config');
      if(portal&&(settings.portal!==portal||settings.officeReady===false))throw Error('La bandeja de este portal está temporalmente indisponible.');
      signingEnabled=settings.formSigning===true;
      configPending=false;
      signingStep.hidden=!signingEnabled;
      const legacyUpload=document.querySelector('#principal');
      if(legacyUpload&&signingEnabled){legacyUpload.disabled=true;legacyUpload.required=false;document.querySelector('#legacy-principal').hidden=true;}
      if(claimForm&&settings.provider){
        const address=document.querySelector('#provider-address');
        if(address)address.textContent=settings.provider;
        else document.querySelector('#provider')?.append(document.createTextNode(' · '+settings.provider));
      }
    }
    await refresh();
  }catch(error){status(error.message,true);}
  finally{updateSubmission();}
}
window.addEventListener('pagehide',event=>{
  if(event.persisted)return;
  if(preparedForm)URL.revokeObjectURL(preparedForm.url);
  if(signedUrl)URL.revokeObjectURL(signedUrl);
});
start();
