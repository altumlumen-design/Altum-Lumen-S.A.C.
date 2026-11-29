const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'sgd.html'),'utf8'),fix=fs.readFileSync(path.join(root,'sgd-firmas/EstadoClientesR47.js'),'utf8');
assert(html.includes(fix),'The deployed portal must include the tested recovery code');
function source(name){const start=html.search(new RegExp('(?:async )?function '+name+'\\('));assert(start>=0,name);const rest=html.slice(start),end=rest.slice(1).search(/\r?\n(?:async )?function /)+1;return rest.slice(0,end);}
function device(server,options={}){
 const calls=[],screens=[],messages=[],routes=[],rendered=[],nodes={fdPanel:{},fdConsent:{checked:true},fdSignPassword:{value:'test-only-password',focus(){}},fdSignButton:{disabled:false,textContent:'Aplicar firma final'},fd3SignBrand:{value:'TEST'},fd3SignType:{value:'TITULAR'},fdSignProgress:{},fdSigningDetail:{},fdDownloadPdfBtn:{disabled:false},fdNotice:{},fdError:{}};
 const doc={documentId:'DOC-test',current_hash:'original-hash',appointment:'A',cargo:'Cargo',plan:{main:'USR-GSCC',vbs:[]},myTurn:true,complete:false,type:'MEMORANDO'},ui={doc,mode:'main',rect:{x:0,y:0,w:240,h:90},viewport:{convertToPdfPoint:(x,y)=>[x,y]},page:0,busy:false};
 const app={token:'TOKEN-A',session:{userId:'USR-GSCC'},currentDraft:'DOC-test',newState:{}};
 function state(){return{raw:{Documento_ID:'DOC-test',Estado:server.emitted?'EMITIDO':'LISTO_PARA_EMITIR',Fecha_Emisión:server.emitted?'19/11/2026 23:08:19':''},signatureCircuit:{prepared:true,complete:!!server.complete,next:server.complete?'':'USR-GSCC'},annexSigning:[]};}
 function outcome(){return{ok:true,documentId:'DOC-test',complete:true,hash:'signed-hash',signatureCircuit:{prepared:true,complete:true,next:''},annexSigning:[]};}
 const c=vm.createContext({app,fdUI:ui,console,setTimeout,clearTimeout,$:id=>nodes[id],document:{getElementById:id=>nodes[id]},confirm:()=>options.confirm!==false,fdContinueEmission:()=>calls.push({name:'PROVEIDO_CONTINUE'}),resetLoginState:()=>{app.token='';app.currentDraft=null;},renderDraftFromResult224:r=>rendered.push(r),normalizedTypeUI233_:v=>v||'',fd3Entropy:()=> 'test-entropy',fdOperationId_:(()=>{let n=0;return()=> 'OP-'+(++n);})(),fdSigningScreen_:(...a)=>screens.push(a),fdSigningStep_:()=>{},fdSigningDone_:(...a)=>screens.push(['DONE',...a]),fdSigningClose_:()=>{},fdClose:()=>{delete nodes.fdPanel;ui.doc=null;},closeModal:()=>{},toast:m=>messages.push(m),go:p=>routes.push(p),refreshCountsQuiet224:()=>{},applyCountHint224:()=>{},loading:()=>{throw Error('Blocking loader in signature workflow');},err:e=>messages.push(e.message),esc:v=>String(v),fdTransientNetworkError_:e=>/network|conexi[oó]n|sigue proces|recibo venci/i.test(e.message||''),fdWait_:()=>Promise.resolve(),fd46StampVisibility_:()=>{nodes.fdSignButton.disabled=!ui.doc?.myTurn;},fdShow:async v=>{ui.doc=v;},fdOpenAnnex:async()=>calls.push({name:'OPEN_ANNEX'})});
 c.fd3ApiBase=async(name,...args)=>{
   calls.push({name,args});
   if(options.handler){const handled=options.handler(name,args,{server,state,outcome,ui,app});if(handled!==undefined)return handled;}
   if(name==='getDraftStateSGD')return state();
   if(name==='fdViewSGD')return server.emitted?{state:'EMITIDO',emittedAt:'19/11/2026 23:08:19'}:server.unprepared?null:{...doc,complete:!!server.complete,myTurn:!server.complete,base64:'test-pdf'};
   if(name==='fdSignSGD'){
    if(server.emitted)return{...outcome(),alreadyEmitted:true,rawState:{Fecha_Emisión:'19/11/2026 23:08:19'}};
    if(!server.complete){server.submissions=(server.submissions||0)+1;server.complete=true;}
    return outcome();
   }
   if(name==='fdSignRecoverySGD')return server.complete?{found:true,...outcome()}:{found:false};
   if(name==='sendDocumentSGD'){
    if(!server.complete)throw Error('Falta completar y sincronizar la firma principal');
    const alreadyEmitted=!!server.emitted;server.emitted=true;return{ok:true,alreadyEmitted};
   }
   throw Error('Unexpected API: '+name);
 };
 c.api=c.fd3ApiBase;
 for(const fn of ['fdRun','fdSignUI','fdSigningToEmission_','fdAnnexVb_','fdLockedSignature_',
    'fdSigningEmissionMode_','fdCanSignAndEmitProveido_','fdEmitProveidoAfterSign39_']){
   vm.runInContext(source(fn).split('\nfdContinueEmission=')[0],c);
 }
 vm.runInContext(fix,c);
 return{c,app,ui,nodes,calls,screens,messages,routes,rendered,state};
}
(async()=>{
 // Two devices looking at the same unsigned document must preserve the first committed signature.
 const server={},a=device(server),b=device(server);await a.c.fdSignUI();await b.c.fdSignUI();assert.equal(server.submissions,1);assert(server.complete);assert.equal(a.ui.doc.myTurn,false);assert.equal(b.ui.doc.myTurn,false);assert.equal(b.nodes.fdSignButton.disabled,true);assert(b.screens.some(x=>x[0]==='DONE'));
 // An emitted document remains emitted, with its original emission date.
 assert.deepEqual(a.calls.map(x=>x.name),['fdSignSGD']);
 assert.deepEqual(b.calls.map(x=>x.name),['fdSignSGD']);
 assert.equal(a.nodes.fdSignPassword.value,'');
 const emitted=device({complete:true,emitted:true});await emitted.c.fdSignUI();assert.deepEqual(emitted.calls.map(x=>x.name),['fdSignSGD']);assert.deepEqual(emitted.routes,['sent']);assert(emitted.messages.some(x=>x.includes('ya estaba guardada')));assert.equal(emitted.app.currentDraft,null);
 const needsPassword=device({});needsPassword.nodes.fdSignPassword.value='';await needsPassword.c.fdSignUI();assert.deepEqual(needsPassword.calls,[]);assert.equal(needsPassword.nodes.fdError.textContent,'Ingrese su clave personal de firma.');
 // A lost response after persistence is recovered without submitting a second signature.
 const recovered=device({}, {handler:(name,args,env)=>{if(name==='fdSignSGD'){env.server.complete=true;env.server.submissions=1;return Promise.reject(Error('Network error'));}}});await recovered.c.fdSignUI();assert.equal(recovered.calls.filter(x=>x.name==='fdSignSGD').length,1);assert(recovered.calls.some(x=>x.name==='fdSignRecoverySGD'));assert(recovered.screens.some(x=>x[0]==='DONE'));
 // The server can reconcile a race even when the other device used a different operation ID.
 const race=device({}, {handler:(name,args,env)=>{if(name==='fdSignSGD'){env.server.complete=true;return Promise.reject(Error('El documento ya no admite esta firma'));}}});await race.c.fdSignUI();assert(race.screens.some(x=>x[0]==='DONE'));assert.deepEqual(race.calls.map(x=>x.name),['fdSignSGD','fdSignRecoverySGD']);assert.equal(race.nodes.fdSignButton.disabled,true);
 const foreign=device({}, {handler:name=>name==='fdSignSGD'?Promise.reject(Error('No es su turno de firma')):undefined});await foreign.c.fdSignUI();assert(!foreign.screens.some(x=>x[0]==='DONE'));assert.equal(foreign.nodes.fdError.textContent,'No es su turno de firma');
 // An unknown result is never resubmitted automatically; an explicit retry keeps its operation ID.
 let attempt=0;const retry=device({}, {handler:(name,args,env)=>{if(name==='fdSignSGD'&&attempt++===0)return Promise.reject(Error('Network error'));}});await retry.c.fdSignUI();assert.equal(retry.calls.filter(x=>x.name==='fdSignSGD').length,1);retry.nodes.fdSignPassword.value='test-only-password';await retry.c.fdSignUI();const submits=retry.calls.filter(x=>x.name==='fdSignSGD');assert.equal(submits.length,2);assert.equal(submits[0].args[2].clientOpId,submits[1].args[2].clientOpId);
 // A corrected password is a new attempt, so a cached validation error cannot trap the user.
 let bad=0;const password=device({}, {handler:name=>{if(name==='fdSignSGD'&&bad++===0)return Promise.reject(Error('Clave incorrecta'));}});await password.c.fdSignUI();assert.deepEqual(password.calls.map(x=>x.name),['fdSignSGD']);assert.equal(password.nodes.fdError.textContent,'Clave incorrecta');password.nodes.fdSignPassword.value='corrected-password';await password.c.fdSignUI();const p=password.calls.filter(x=>x.name==='fdSignSGD');assert.notEqual(p[0].args[2].clientOpId,p[1].args[2].clientOpId);
 // A response from a previous account cannot update the current account's view.
 let release;const switched=device({}, {handler:name=>name==='fdSignSGD'?new Promise(r=>{release=r;}):undefined});const pending=switched.c.fdSignUI();while(!release)await new Promise(r=>setImmediate(r));assert.equal(switched.nodes.fdSignButton.textContent,'Firmando…');assert.equal(switched.screens.length,0);let readerWorked=false;await switched.c.fdRun(()=>{readerWorked=true;});assert(readerWorked,'A read-only action can complete while the signature is pending');await switched.c.fdSignUI();assert.equal(switched.calls.length,1);switched.c.resetLoginState();switched.app.token='TOKEN-B';release({documentId:'DOC-test',complete:true});await pending;assert.equal(switched.ui.doc,null);assert.equal(switched.ui.busy,false);assert(!switched.screens.some(x=>x[0]==='DONE'));
 // The existing unsigned circuit is opened rather than prepared again.
 const existing=device({});assert.equal(await existing.c.fd47OpenExisting_('DOC-test','TOKEN-A'),true);assert.deepEqual(existing.calls.map(x=>x.name),['fdViewSGD']);assert.equal(existing.ui.doc.myTurn,true);
 const unprepared=device({unprepared:true});assert.equal(await unprepared.c.fd47OpenExisting_('DOC-test','TOKEN-A'),false);assert.deepEqual(unprepared.calls.map(x=>x.name),['fdViewSGD']);
 // Updating an unsigned document does not attempt to recover nonexistent signatures.
 const sync=device({});await sync.c.fdSyncUI();assert(!sync.calls.some(x=>x.name==='fdRecoverSGD'));assert.equal(sync.ui.doc.myTurn,true);sync.ui.mode='annex';sync.ui.doc.annexId='ANX';await sync.c.fdSyncUI();assert(sync.calls.some(x=>x.name==='OPEN_ANNEX'));
 // A late emission response is accepted only after the server confirms the emitted state.
 const emission=device({complete:true},{handler:(name,args,env)=>{if(name==='sendDocumentSGD'){env.server.emitted=true;return Promise.reject(Error('Network error'));}}});await emission.c.emitCurrent();assert.deepEqual(emission.routes,['sent']);assert.equal(emission.app.currentDraft,null);assert.equal(emission.calls.filter(x=>x.name==='sendDocumentSGD').length,1);
 const already=device({complete:true,emitted:true});await already.c.emitCurrent();assert.deepEqual(already.calls.map(x=>x.name),['sendDocumentSGD']);assert.deepEqual(already.routes,['sent']);
 const unsigned=device({});await unsigned.c.emitCurrent();assert.deepEqual(unsigned.calls.map(x=>x.name),['sendDocumentSGD']);assert(unsigned.messages.some(m=>m.includes('Falta completar')));
 // The saved receipt works with an unrelated draft in the background and never submits on Continue.
 a.app.currentDraft='OTHER-draft';await a.c.fdSigningToEmission_();
 assert.deepEqual(a.calls.map(x=>x.name),['fdSignSGD']);
 assert(a.screens.some(x=>x[0]==='Listo para emitir'&&x[3].includes('data-document-id="DOC-test"')));
 assert.equal(a.app.currentDraft,'OTHER-draft');
 const reopen=device({complete:true});Object.assign(reopen.ui.doc,{complete:true,canContinueEmission:true});
 await reopen.c.fdContinueEmission();assert.deepEqual(reopen.calls,[]);assert.equal(reopen.screens.at(-1)[0],'Listo para emitir');
 // A new saved principal signature reveals the final action without fetching its signed PDF.
 const ready=device({});
 vm.runInContext(source('fdSigningDone_'),ready.c);
 vm.runInContext(source('fdDownloadCurrent'),ready.c);
 let signingControlsRemoved=false;
 ready.nodes.fdPanel.querySelectorAll=selector=>{
  assert.match(selector,/\.fdSignAction/);
  return[{remove(){signingControlsRemoved=true;}}];
 };
 await ready.c.fdSignUI();
 assert.deepEqual(ready.calls.map(x=>x.name),['fdSignSGD']);
 assert.equal(ready.screens.at(-1)[0],'Listo para emitir');
 assert.match(ready.screens.at(-1)[3],/emitCurrent/);
 assert.match(ready.screens.at(-1)[3],/Ver documento firmado/);
 assert(signingControlsRemoved);
 assert(ready.nodes.fdDownloadPdfBtn.disabled);
 assert.match(ready.nodes.fdNotice.textContent,/anterior/);
 ready.c.fdDownloadCurrent();
 assert.match(ready.messages.at(-1),/versión firmada/);

 const annex=device({}, {handler:(name,args)=>{
  if(name==='fd31SignAnnexSGD'){
   assert.equal(args[3].type,'VB_AVANZADA','El visto bueno usa únicamente el sello corto');
   assert.equal(args[3].emitAfterSign,undefined);
   return {ok:true,completedRequest:{id:'REQ',action:'VISTO_BUENO'},nextRequest:{requestId:'NEXT'}};
  }
 }});
 annex.ui.mode='annex';
 Object.assign(annex.ui.doc,{annexId:'ANX',requestId:'REQ',requestedAction:'VISTO_BUENO'});
 annex.nodes.fd3SignType.value='AVANZADA';
 let nextRequest;
 annex.c.fdApplyAnnexActionLocal42_=receipt=>{nextRequest=receipt.nextRequest.requestId;};
 for(const fn of ['fdSigningFinishExternal_','fdSigningDone_'])vm.runInContext(source(fn),annex.c);
 await annex.c.fdSignUI();
 assert.equal(nextRequest,'NEXT');assert.equal(annex.ui.doc,null);
 assert.deepEqual(annex.calls.map(x=>x.name),['fd31SignAnnexSGD']);
 assert.deepEqual(annex.routes,['annex-signatures']);
 assert.equal(annex.screens.length,0);
 assert.match(annex.messages.at(-1),/Visto bueno registrado/);

 const draftAnnex=device({});
 draftAnnex.nodes.refsArea={};
 draftAnnex.c.fdApplyAnnexActionLocal42_=()=>{};
 for(const fn of ['fdSigningFinishExternal_','fdSigningDone_'])vm.runInContext(source(fn),draftAnnex.c);
 await draftAnnex.c.fdSigningDone_({completedRequest:{action:'FIRMA'}},'annex');
 assert.equal(draftAnnex.ui.doc,null);
 assert.deepEqual(draftAnnex.routes,[]);
 assert.deepEqual(draftAnnex.calls.map(x=>x.name),['getDraftStateSGD']);
 assert.equal(draftAnnex.rendered.length,1);
 const proveido=device({complete:true});proveido.ui.doc.type='PROVEIDO';await proveido.c.fdContinueEmission();
 assert.deepEqual(proveido.calls.map(x=>x.name),['PROVEIDO_CONTINUE']);

 function enableProveidoEmission(d){
  d.ui.doc.type='PROVEIDO';
  d.nodes.fdSignButton.dataset={signAndEmit:'proveido'};
  d.nodes.fdSignButton.textContent='Firmar y emitir proveído';
  d.c.confirm=()=>{throw Error('El proveído no debe abrir una confirmación adicional');};
 }
 const automaticProveido=device({}, {handler:(name,args,{server})=>{
  if(name==='fdSignSGD')assert.equal(args[2].emitAfterSign,undefined);
  if(name==='fd3EmitProveidoSGD'){
   assert(server.complete);
   assert.deepEqual(Array.from(args),['TOKEN-A','DOC-test',true]);
   server.emitted=true;return {ok:true,targets:2};
  }
 }});
 enableProveidoEmission(automaticProveido);
 await automaticProveido.c.fdSignUI();
 assert.deepEqual(automaticProveido.calls.map(x=>x.name),['fdSignSGD','fd3EmitProveidoSGD']);
 assert.deepEqual(automaticProveido.routes,['sent']);
 assert.equal(automaticProveido.app.currentDraft,null);

 const recoveredProveido=device({}, {handler:(name,args,{server})=>{
  if(name==='fd3EmitProveidoSGD'){server.emitted=true;return Promise.reject(Error('Network error'));}
 }});
 enableProveidoEmission(recoveredProveido);
 await recoveredProveido.c.fdSignUI();
 assert.deepEqual(recoveredProveido.calls.map(x=>x.name),['fdSignSGD','fd3EmitProveidoSGD','getDraftStateSGD']);
 assert.deepEqual(recoveredProveido.routes,['sent']);

 const failedProveido=device({}, {handler:(name,args,{server})=>{
  if(name==='fd3EmitProveidoSGD'){
   if(!server.failed){server.failed=true;return Promise.reject(Error('No se pudo registrar la emisión'));}
   server.emitted=true;return {ok:true};
  }
 }});
 enableProveidoEmission(failedProveido);
 await failedProveido.c.fdSignUI();
 assert.match(failedProveido.screens.at(-1)[1],/La firma quedó guardada/);
 assert.match(failedProveido.screens.at(-1)[3],/Reintentar emisión/);
 assert.deepEqual(failedProveido.routes,[]);
 await failedProveido.c.fdEmitProveidoAfterSign39_('DOC-test');
 assert.deepEqual(failedProveido.calls.map(x=>x.name),['fdSignSGD','fd3EmitProveidoSGD','fd3EmitProveidoSGD']);
 assert.deepEqual(failedProveido.routes,['sent']);

 const otherSigner=device({});enableProveidoEmission(otherSigner);otherSigner.ui.doc.plan.main='OTHER';
 await otherSigner.c.fdSignUI();assert.deepEqual(otherSigner.calls,[]);
 const noProveidoConsent=device({});enableProveidoEmission(noProveidoConsent);noProveidoConsent.nodes.fdConsent.checked=false;
 await noProveidoConsent.c.fdSignUI();assert.deepEqual(noProveidoConsent.calls,[]);

 const continueState=device({complete:true});continueState.ui.postSignState={documentId:'WRONG',canContinueEmission:true};await continueState.c.fdContinueEmission();
 assert.deepEqual(continueState.calls.map(x=>x.name),['getDraftStateSGD']);
 assert.equal(continueState.screens[0][0],'Consultando el circuito');assert.equal(continueState.screens.at(-1)[0],'Listo para emitir');
 const pendingCircuit=device({complete:false});await pendingCircuit.c.fdContinueEmission();
 assert.equal(pendingCircuit.rendered.length,1);assert.equal(pendingCircuit.rendered[0].signatureCircuit.complete,false);
 const canceled=device({complete:true},{confirm:false});await canceled.c.emitCurrent();assert.deepEqual(canceled.calls,[]);

 // Explicit signing and emission uses one RPC and opens the emitted folder only after confirmation.
 function enableSignAndEmit(d){
  d.ui.doc.canSignAndEmit=true;
  d.nodes.fdSignButton.dataset={signAndEmit:'true'};
  d.nodes.fdSignButton.textContent='Firmar y emitir';
 }
 const combined=device({}, {confirm:false,handler:(name,args,{server,outcome})=>{
  if(name!=='fdSignSGD')throw Error('Unexpected combined request: '+name);
  assert.equal(args[2].emitAfterSign,true);
  server.complete=true;server.emitted=true;
  return{...outcome(),emission:{ok:true}};
 }});
 enableSignAndEmit(combined);
 await combined.c.fdSignUI();
 assert.deepEqual(combined.calls.map(x=>x.name),['fdSignSGD']);
 assert.deepEqual(combined.routes,['sent']);
 assert.equal(combined.app.currentDraft,null);
 assert.equal(combined.ui.doc,null);

 const unsignedConsent=device({});enableSignAndEmit(unsignedConsent);unsignedConsent.nodes.fdConsent.checked=false;
 await unsignedConsent.c.fdSignUI();assert.deepEqual(unsignedConsent.calls,[]);
 for(const unavailable of [
  {canSignAndEmit:false},
  {type:'PROVEIDO'},
  {resolutionMode:true,plan:{main:'OTHER',vbs:['USR-GSCC']}},
  {state:'ANULADO'},
 ]){
  const signOnly=device({});enableSignAndEmit(signOnly);Object.assign(signOnly.ui.doc,unavailable);
  await signOnly.c.fdSignUI();
  assert.deepEqual(signOnly.calls,[]);
  assert.match(signOnly.nodes.fdError.textContent,/ya no está disponible/);
  signOnly.nodes.fdSignButton.dataset.signAndEmit='false';
  signOnly.ui.vbPlacement={page:0};
  await signOnly.c.fdSignUI();
  assert.equal(signOnly.calls[0].args[2].emitAfterSign,undefined);
  assert.deepEqual(signOnly.routes,[]);
 }
 const unauthorizedControl=device({});unauthorizedControl.ui.doc.canSignAndEmit=true;
 await unauthorizedControl.c.fdSignUI();assert.equal(unauthorizedControl.calls[0].args[2].emitAfterSign,undefined);

 // A signed receipt with an emission failure is retried explicitly against the exact signed hash.
 const partial=device({}, {handler:(name,args,{server,outcome})=>{
  if(name==='fdSignSGD'){
   server.complete=true;
   return{...outcome(),canContinueEmission:true,emissionError:'No se pudo registrar el envío.'};
  }
 }});
 enableSignAndEmit(partial);await partial.c.fdSignUI();
 assert.deepEqual(partial.calls.map(x=>x.name),['fdSignSGD']);
 assert.deepEqual(partial.routes,[]);
 assert.equal(partial.screens.at(-1)[0],'Emisión pendiente');
 assert.match(partial.screens.at(-1)[1],/La firma quedó guardada/);
 assert.match(partial.screens.at(-1)[3],/Reintentar emisión/);
 const retryEmissionButton={textContent:'Reintentar emisión',disabled:false,closest:()=>partial.nodes.fdPanel};
 await partial.c.emitCurrent(retryEmissionButton,'DOC-test');
 assert.deepEqual(partial.calls.at(-1).args,['TOKEN-A','DOC-test','signed-hash']);
 assert.deepEqual(partial.routes,['sent']);

 const unresolved=device({}, {handler:(name,args,{server,outcome})=>{
  if(name==='fdSignSGD'){server.complete=true;throw Error('Network error');}
  if(name==='fdSignRecoverySGD')return{...outcome(),found:true};
 }});
 enableSignAndEmit(unresolved);await unresolved.c.fdSignUI();
 assert.deepEqual(unresolved.calls.map(x=>x.name),['fdSignSGD','fdSignRecoverySGD','sendDocumentSGD']);
 assert.deepEqual(unresolved.calls.at(-1).args,['TOKEN-A','DOC-test','signed-hash']);
 assert.deepEqual(unresolved.routes,['sent']);

 const legacy=device({}, {confirm:false});
 assert.equal(legacy.c.fdSigningEmissionMode_(legacy.ui.doc,'main'),'signed');
 legacy.nodes.fdSignButton.dataset={signAndEmit:'signed'};
 legacy.nodes.fd3SignType.value='ENCARGO';
 await legacy.c.fdSignUI();
 assert.equal(legacy.calls[0].args[2].type,'TITULAR');
 assert.equal(legacy.calls[0].args[2].emitAfterSign,undefined);
 assert.deepEqual(legacy.calls.map(x=>x.name),['fdSignSGD','sendDocumentSGD']);
 assert.deepEqual(legacy.calls[1].args,['TOKEN-A','DOC-test','signed-hash']);
 assert.deepEqual(legacy.routes,['sent']);

 const pendingOwner=device({}, {handler:(name,args,{outcome})=>{
  if(name==='fdSignSGD')return {...outcome(),canContinueEmission:false};
 }});
 pendingOwner.nodes.fdSignButton.dataset={signAndEmit:'signed'};
 await pendingOwner.c.fdSignUI();
 assert.deepEqual(pendingOwner.calls.map(x=>x.name),['fdSignSGD']);
 assert.deepEqual(pendingOwner.routes,[]);

 const legacyResolution=device({}, {confirm:false});
 legacyResolution.ui.doc.type='RESOLUCION';
 legacyResolution.ui.doc.resolutionMode=true;
 legacyResolution.nodes.fdSignButton.dataset={signAndEmit:'signed'};
 await legacyResolution.c.fdSignUI();
 assert.deepEqual(legacyResolution.calls.map(x=>x.name),['fdSignSGD','sendDocumentSGD']);
 assert.deepEqual(legacyResolution.routes,['sent']);

 const emittedReplay=device({complete:true,emitted:true});
 enableSignAndEmit(emittedReplay);await emittedReplay.c.fdSignUI();
 assert.deepEqual(emittedReplay.calls.map(x=>x.name),['fdSignSGD']);
 assert.deepEqual(emittedReplay.routes,['sent']);
 const wrongReceipt=device({}, {handler:(name,args,{outcome})=>({...outcome(),documentId:'WRONG',emission:{ok:true}})});
 enableSignAndEmit(wrongReceipt);await wrongReceipt.c.fdSignUI();
 assert.deepEqual(wrongReceipt.routes,[]);
 assert.match(wrongReceipt.nodes.fdError.textContent,/comprobante no coincide/);

 let finishEmission;const timed=device({complete:true},{handler:name=>name==='sendDocumentSGD'?new Promise(r=>{finishEmission=r;}):undefined});
 const submitButton={textContent:'Emitir documento',disabled:false,closest:()=>timed.nodes.fdPanel};
 const runEmission=timed.c.emitCurrent(submitButton,'DOC-test');
 assert.equal(submitButton.textContent,'Emitiendo…');assert.equal(timed.nodes.fdSigningDetail.textContent,'Registrando el envío…');
 await timed.c.emitCurrent(submitButton,'DOC-test');assert.equal(timed.calls.length,1);
 timed.c.fdClose();finishEmission({ok:true});await runEmission;assert.deepEqual(timed.routes,[]);
 const stale=device({complete:true,emitted:true});stale.c.renderDraftFromResult224(stale.state());assert.equal(stale.rendered.length,0);assert.equal(stale.ui.doc.state,'EMITIDO');
 await assert.rejects(device({}).c.fd47Bounded_(new Promise(()=>{}),10),/no respondió a tiempo/);
 // Polling keeps the initiating session and has a deadline even if a server call never responds.
 const stalled=device({});let now=0;stalled.c.Date={now:()=>{now+=60000;return now;}};stalled.c.setTimeout=(f,ms)=>setTimeout(f,Math.min(ms,5));stalled.c.fd3ApiBase=()=>new Promise(()=>{});await assert.rejects(stalled.c.fd3PollCall_('JOB','TOKEN-A'),/conexión|procesándose/);
 const session=device({});session.app.token='TOKEN-B';await assert.rejects(session.c.fd3PollCall_('JOB','TOKEN-A'),/sesión cambió/);
 console.log('PASS: two devices, saved signatures, emitted state, lost responses, stable retry IDs, corrected passwords, session isolation, unsigned sync, emission recovery and bounded waiting');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
