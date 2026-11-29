const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {randomUUID,createHash} = require('node:crypto');
const integrate = require('../scripts/integrar-publicaciones-sgd.cjs');

const root = path.resolve(__dirname,'..');
const backend = fs.readFileSync(path.join(root,'sgd-apps-script/PublicacionesPortal.gs'),'utf8');
const html = fs.readFileSync(path.join(root,'sgd.html'),'utf8');
const saved = [];
const dispatched = [];
const pdf = Buffer.from('%PDF-1.4 oficial');
const hash = createHash('sha256').update(pdf).digest('hex');
const docs = [
  {Documento_ID:'one', Tipo:'Resolución', 'Número':'RESOLUCIÓN DE GERENCIA GENERAL N.° 00130-2026-AL/GG',
    Fecha_Emisión:'28/11/2026 09:17:00', Estado:'EMITIDO', Oficina_Origen:'GG', PDF_Final_ID:'pdf-1', PDF_Hash:hash},
  {Documento_ID:'draft', Tipo:'Resolución', Estado:'BORRADOR', Oficina_Origen:'GG'},
  {Documento_ID:'other', Tipo:'Resolución', Estado:'EMITIDO', Oficina_Origen:'GG'},
];
const routes = [
  {Documento_ID:'one', Oficina_Destino:'OIII', Estado:'PENDIENTE'},
  {Documento_ID:'draft', Oficina_Destino:'OIII', Estado:'PENDIENTE'},
  {Documento_ID:'other', Oficina_Destino:'OIII', Estado:'REMISIÓN_REVOCADA'},
];
const properties = {ALTUM_PORTAL_APP_ID:'18',ALTUM_PORTAL_INSTALLATION_ID:'31',
  ALTUM_PORTAL_APP_KEY:'mock',ALTUM_PORTAL_WORKER_KEY:'test-key'};
const sessions = {
  image:{officeCode:'OIII',role:'ADMIN',displayName:'Responsable de Imagen',userId:'U-IMG'},
  other:{officeCode:'GG',role:'RESPONSABLE_OFICINA'},
  support:{officeCode:'OIII',role:'APOYO'},
  master:{officeCode:'OIII',role:'MAESTRO'},
};
let now = '28/11/2026 12:00:00';
const context = vm.createContext({
  sgdQueueOfficeUser_(session){
    if (['APOYO','MAESTRO'].includes(session.role)) throw Error('Cuenta responsable requerida');
    return session;
  },
  authSession_:token=>sessions[token], norm_:value=>String(value||'').toUpperCase(), clean_:value=>String(value||'').trim(),
  rows_:()=>docs, getById_:(_,__,id)=>docs.find(doc=>doc.Documento_ID===id),
  rowsByField_:(table,column,key)=>(table==='DESTINATARIOS'?routes:[]).filter(row=>row[column]===key),
  fd31IsResolutionType_:type=>/resoluci[oó]n/i.test(type),
  getOffice_:()=>({Nombre:'Gerencia General'}), sgdAgendaDate_:()=> '2026-11-28',
  ensureSheet_:()=>{}, getDb_:()=>{}, getAiStatusInternal_:()=>({enabled:true}), geminiApiKey240_:()=> 'test-ai-key',
  callGeminiFree240_:(_,req)=>{
    assert.equal(req.contents.length,1);
    assert.equal(req.contents[0].parts[0].text,'Artículo 1. Aprobar el instrumento.');
    return {raw:'{"candidates":[{"content":{"parts":[{"text":"Aprueba el instrumento."}]}}]}'};
  },
  sgdQueueEvents_:(_,column,key)=>saved.filter(event=>column!=='Documento_ID'||event.documentId===key),
  sgdWriteQueueEvent_:(_,office,id,event)=>saved.push({...event,documentId:id}),
  fdLocked_:f=>f(), audit_:()=>{}, now_:()=>({text:now}),
  Utilities:{getUuid:randomUUID,base64Encode:bytes=>Buffer.from(bytes).toString('base64')},
  DriveApp:{getFileById:()=>({isTrashed:()=>false,getSize:()=>pdf.length,getBlob:()=>({getBytes:()=>pdf})})},
  fdHash_:bytes=>createHash('sha256').update(bytes).digest('hex'),
  PropertiesService:{getScriptProperties:()=>({getProperty:key=>properties[key]})},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({setMimeType:()=>JSON.parse(text)})},
});
vm.runInContext(backend,context);
context.sgdPortalGitToken_=()=> 'installation-token';
context.sgdPortalGitApi_=(route,token,payload)=>dispatched.push({route,token,payload});
const submit = (request) => context.requestSgdPortalPublicationSGD('image','one',request);
const api = (action,fields={}) => context.sgdPortalWorkerResponse_({postData:{contents:JSON.stringify(
  {key:'test-key',job:saved.at(-1)?.job,action,...fields}
)}});

for (const denied of ['other','support','master']) {
  assert.throws(()=>context.getSgdPortalModuleSGD(denied));
  assert.throws(()=>context.listSgdPortalPublicationsSGD(denied));
  assert.throws(()=>context.getSgdPortalPublicationSGD(denied,'one'));
  assert.throws(()=>context.suggestSgdPortalExtractSGD(denied,'one','Artículo 1. Prueba'));
  assert.throws(()=>context.requestSgdPortalPublicationSGD(denied,'one',{}));
}
assert.equal(context.getSgdPortalModuleSGD('image').enabled,true);
assert.deepEqual(Array.from(context.listSgdPortalPublicationsSGD('image'),row=>row.id),['one']);
const preview = context.getSgdPortalPublicationSGD('image','one');
assert.equal(preview.record.title,'Resolución de Gerencia General N.° 00130-2026-AL/GG');
assert.throws(()=>context.getSgdPortalPublicationSGD('image','other'));
assert.throws(()=>context.suggestSgdPortalExtractSGD('image','one','Artículo 1. Uno.\nArtículo 2. Dos.'));
assert.equal(context.suggestSgdPortalExtractSGD('image','one','Artículo 1. Aprobar el instrumento.').extract,'Aprueba el instrumento.');
assert.throws(()=>submit({operation:'PUBLICAR',summary:'Aprueba el instrumento.'}));
assert.equal(saved.length,0);
assert.equal(submit({operation:'PUBLICAR',summary:'Aprueba el instrumento.',confirmed:true}).queued,true);
assert.equal(dispatched.length,1);
assert.equal(saved[0].actor,'U-IMG');
assert.equal(api('prepare',{key:'incorrecta'}).ok,false);
assert.equal(api('prepare').record.summary,'Aprueba el instrumento.');
assert.equal(api('file',{index:0}).base64,pdf.toString('base64'));
assert.equal(api('file',{index:4}).ok,false);
assert.equal(api('review').ok,true);
assert.equal(api('finish',{success:true}).ok,false);
now = '28/11/2026 12:01:24';
assert.equal(api('finish',{success:true,commit:'a'.repeat(40)}).ok,true);
let last = saved.at(-1);
assert.equal(last.status,'PUBLICADA');
assert.equal(last.at,now);
assert.equal(api('prepare').done,true);
assert.throws(()=>submit({operation:'RETIRAR',expected:last.revision,reason:''}));
assert.throws(()=>submit({operation:'RETIRAR',expected:'obsoleta',reason:'Corregir extracto'}));
assert.equal(submit({operation:'RETIRAR',expected:last.revision,reason:'Corregir extracto'}).queued,true);
assert.equal(api('prepare').operation,'RETIRAR');
assert.equal(api('file',{index:0}).ok,false);
assert.equal(api('finish',{success:true,commit:'b'.repeat(40)}).ok,true);
last = saved.at(-1);
assert.equal(last.status,'RETIRADA');
assert.equal(last.reason,'Corregir extracto');
assert.equal(docs[0].Estado,'EMITIDO');
assert.equal(api('finish',{success:true,commit:'b'.repeat(40)}).ok,true);
assert.equal(saved.filter(row=>row.status==='RETIRADA').length,1);
const source = [
  'function listDocumentsSGD() {}',
  'const actions = {',
  '    listDocumentsSGD,',
  '};',
  'function emit(resolutionType,s,internal,copyMap,getOffice_){',
  '    internal.forEach(code=>{if(code===s.officeCode||!getOffice_(code))return;});',
  '    return internal;',
  '}',
].join('\n');
const copy = vm.createContext({});
vm.runInContext(integrate(source,backend),copy);
const office = ()=>true;
assert.deepEqual(copy.emit(true,{officeCode:'GG'},['DA'],{},office),['DA','OIII']);
assert.deepEqual(copy.emit(true,{officeCode:'GG'},['DA','OIII'],{},office),['DA','OIII']);
assert.deepEqual(copy.emit(false,{officeCode:'GG'},['DA'],{},office),['DA']);
assert.throws(()=>integrate(source.replace('    listDocumentsSGD,',''),backend));
assert.match(html,/getSgdPortalModuleSGD/);
console.log('PASS publicaciones: permiso de oficina, copias, emisión, JSON oficial, extracto, historial y retiro.');
