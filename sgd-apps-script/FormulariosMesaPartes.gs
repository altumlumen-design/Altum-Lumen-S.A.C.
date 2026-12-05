function mpvFormSigningSecret_(){
  const props=fdProps_(),key='MPV_FORM_SIGNING_SECRET';
  let secret=props.getProperty(key);
  if(secret)return secret;
  return fdLocked_(()=>{
    secret=props.getProperty(key);
    if(!secret){secret=Utilities.getUuid()+Utilities.getUuid();props.setProperty(key,secret);}
    return secret;
  });
}

function mpvFormData_(input,portal){
  const data=mpvData_(input,portal);
  if(!data.email||input.privacyConsent!=='si')mpvError_('Confirma el tratamiento de datos y revisa el correo.');
  if(data.kind==='mesa'&&input.emailNotifications!=='si')mpvError_('Autoriza las comunicaciones al correo indicado.');
  if(data.kind==='libro'&&!['si','no'].includes(input.emailNotifications))mpvError_('Elige el medio de respuesta.');
  data.privacyConsent='Sí';
  data.responseMethod=input.emailNotifications==='si'?'Correo electrónico':'Carta al domicilio indicado';
  return data;
}

function mpvFormTicketMac_(id,password,data,annexes,ticket){
  const message=JSON.stringify([id,password,data,annexes,ticket.expires,ticket.sourceHash]);
  return fdHex_(Utilities.computeHmacSha256Signature(message,mpvFormSigningSecret_()));
}

function mpvFormTicketValid_(r,data,annexes){
  const ticket=r.ticket||{};
  const expected=typeof ticket.mac==='string'&&/^[0-9a-f]{64}$/i.test(ticket.mac)&&Number.isSafeInteger(ticket.expires)&&ticket.expires>Date.now()&&
    typeof ticket.sourceHash==='string'&&/^[0-9a-f]{64}$/i.test(ticket.sourceHash)?mpvFormTicketMac_(r.id,r.password,data,annexes,ticket):'';
  if(!expected||ticket.mac!==expected)mpvError_('El formulario cambió o venció. Vuelve a prepararlo antes de registrar.');
  if(r.conformity!==true)mpvError_(data.kind==='mesa'?'Confirma que adjuntaste el FUT firmado.':'Confirma la conformidad con el contenido de la Hoja de Reclamación.');
  return ticket.sourceHash;
}

function mpvFormPdf_(data,ref,date,annexes,registration){
  const esc=mpvEscape_,book=data.kind==='libro';
  const formTitle=book?'Hoja de Reclamación':'Formulario Único de Trámite';
  const prop=(label,value)=>value?'<div class="field"><b>'+label+'</b><br>'+esc(value).replace(/\n/g,'<br>')+'</div>':'';
  const section=(title,content)=>'<section><h2>'+title+'</h2>'+content+'</section>';
  const annexList=annexes.length?'<ol>'+annexes.map(file=>'<li>'+esc(file.name)+'</li>').join('')+'</ol>':'<p>Sin documentos adjuntos.</p>';
  const applicant=section(book?'Identificación de la persona reclamante':'Identificación de quien presenta',prop(data.company?'Representante':'Nombres y apellidos',data.name)+prop('Identificación',data.idType+' '+data.idNumber)+prop('Razón social',data.company)+prop('RUC',data.ruc)+prop('Padre, madre o representante',data.representative)+prop('Domicilio',data.address)+prop('Correo electrónico',data.email)+prop('Teléfono',data.phone));
  const matter=book?section('Bien o servicio',prop('Tipo',data.productType)+prop('Descripción',data.product)+prop('Monto reclamado',data.amount?'S/ '+data.amount:''))+
    section('Detalle y pedido',prop('Tipo de registro',data.claimType)+prop('Detalle',data.detail)+prop('Pedido',data.request)+prop('Medio de respuesta',data.responseMethod)):
    section('Solicitud',prop('Asunto',data.subject)+prop('Tipo de documento',data.other||data.docType)+prop('Área destinataria indicada',data.addressee)+prop('Referencia presentada',data.number)+prop('Pedido y sustento',data.detail)+prop('Comunicaciones',data.responseMethod));
  const actions=book?section('Observaciones y acciones del proveedor',prop('Acciones adoptadas','Pendiente de atención')+prop('Fecha de comunicación de la respuesta','Pendiente')):'';
  const signature=registration?'<p class="conformity"><b>Conformidad electrónica de quien presenta</b><br>'+esc(data.name)+' confirmó el contenido de esta hoja el '+esc(date)+' (Lima).</p>':book?'<p class="conformity">Vista previa. La conformidad se registra en el Libro Virtual.</p>':'<div class="signature">Firma de quien presenta</div>';
  const reference=registration?prop('Número de hoja',registration.number)+prop('Expediente',registration.expediente):prop('Referencia de preparación',ref);
  const footer=book?'Reglamento del Libro de Reclamaciones · Anexo I':'Reglamento General de Gestión y Procedimientos Internos · Arts. 67 a 69';
  const html='<html><head><meta charset="utf-8"><style>@page{size:A4;margin:15mm}body{font:10pt Arial;color:#142c3b}header{border-bottom:2pt solid #142c3b;padding-bottom:7pt}h1{margin:10pt 0 3pt;font-size:21pt}h2{margin:12pt 0 4pt;border-bottom:1pt solid #cbd7de;padding-bottom:2pt;font-size:11pt;page-break-after:avoid}p,ol{margin:3pt 0;line-height:1.3}.field{margin:3pt 0;line-height:1.25;overflow-wrap:anywhere}.field b{font-size:9pt}.signature{margin-top:22mm;width:63%;border-top:1pt solid #93a8b5;padding-top:5pt;page-break-inside:avoid}.conformity{margin:9pt 0}footer{margin-top:14pt;border-top:1pt solid #cbd7de;padding-top:5pt;font-size:8pt;color:#496071}</style></head><body><header><b>ALTUM LUMEN S.A.C. · RUC 20614458918</b></header><h1>'+formTitle+'</h1><p>'+(book?'Libro de Reclamaciones Virtual':'Mesa de Partes Virtual · Oficina de Trámite Documentario y Atención al Cliente')+'</p>'+reference+prop(registration?'Fecha de ingreso':'Fecha de preparación',date+' (Lima)')+(book?prop('Domicilio del establecimiento',data.provider):'')+applicant+matter+section('Documentos adjuntos',annexList)+actions+signature+'<footer>'+footer+'</footer></body></html>';
  return Utilities.newBlob(html,'text/html','Formulario.html').getAs('application/pdf');
}

function mpvPrepareForm_(r){
  const portal=mpvPortal_(r);
  if(portal===MPV_CENTRO||!mpvKey_(r.id)||!mpvKey_(r.password))mpvError_('La sesión de preparación no es válida.');
  const data=mpvFormData_(r.data||{},portal),annexes=mpvManifest_(r.annexes,'libro');
  if(data.kind==='mesa'&&annexes.length>29)mpvError_('Solo se admiten 29 anexos con el FUT.');
  mpvChallenge_(r);
  const ref=(data.kind==='mesa'?'FUT-':'LR-')+r.id.slice(0,12);
  const pdf=mpvFormPdf_(data,ref,now_().text,annexes,null),bytes=pdf.getBytes();
  const ticket={expires:Date.now()+6*60*60*1000,sourceHash:fdHash_(bytes)};
  ticket.mac=mpvFormTicketMac_(r.id,r.password,data,annexes,ticket);
  return {ticket,name:ref+'.pdf',base64:Utilities.base64Encode(bytes)};
}

function mpvValidateFutUpload_(bytes,sourceHash){
  if(fdHash_(bytes)===sourceHash)mpvError_('Este es el PDF original. Firma el FUT y carga el archivo firmado.');
}

function mpvNextComplaintNumber_(year){
  const prefix='LR-',suffix='-'+year;
  const last=rows_(MPV_TABLE).reduce((max,row)=>{
    const value=String(row.simpleNumber||'');
    return value.startsWith(prefix)&&value.endsWith(suffix)?Math.max(max,Number(value.slice(prefix.length,-suffix.length))||0):max;
  },0);
  return prefix+String(last+1).padStart(9,'0')+suffix;
}

function mpvCommitWithReceipt_(r){
  const receipt=mpvCommit_(r);
  if(!receipt.complaintAvailable)return receipt;
  try{
    receipt.copySent=fdLocked_(()=>{
      const row=mpvRow_(r);
      if(row.complaintMailed)return true;
      const folder=DriveApp.getFolderById(row.folder),name='Hoja-de-Reclamacion-'+row.simpleNumber+'.pdf';
      const file=findFileByName230_(folder,name);
      if(!file)return false;
      const data=JSON.parse(folder.getFilesByName('Ficha.json').next().getBlob().getDataAsString());
      if(MailApp.getRemainingDailyQuota()<1)return false;
      MailApp.sendEmail({to:data.email,subject:'Copia de la Hoja de Reclamación '+row.simpleNumber,
        body:'Adjuntamos la copia del registro '+row.simpleNumber+', recibido el '+receipt.date+' (Lima).\n\nALTUM LUMEN S.A.C.',
        attachments:[file.getBlob().setName(name)],name:'Mesa de Partes · Altum Lumen'});
      updateRowById_(MPV_TABLE,'id',r.id,{complaintMailed:now_().iso});
      SpreadsheetApp.flush();
      return true;
    });
  }catch(error){receipt.copySent=false;}
  return receipt;
}
