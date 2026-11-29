const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');

const repository = 'altumlumen-design/Altum-Lumen-S.A.C.';
const publicBase = 'https://altumlumen-design.github.io/Altum-Lumen-S.A.C./';
const catalogFile = 'data/publicaciones.json';
const sha256 = file => createHash('sha256').update(file).digest('hex');

function validate(record) {
  const code = /^(\d{1,8})-(20\d{2})-AL\/([A-Z0-9]+(?:-[A-Z0-9]+)*)$/.exec(record?.code);
  if (!code || record.id !== record.code.toLowerCase().replace('/', '-') ||
      record.year !== Number(code[2]) || !record.title?.endsWith(record.code) ||
      !record.type || !record.office || typeof record.summary !== 'string' ||
      !record.summary.trim() || record.summary.length > 460) {
    throw Error('Los datos de la resolución no son válidos.');
  }
}

function publicationFiles(record, count) {
  const stem = 'documentos/actos-resolutivos/'+record.year+'/portal/'+record.id;
  return {
    page:'actos/'+record.id+'.html',
    pdf:stem+'.pdf',
    annexes:Array.from({length:Math.max(0,count-1)},(_,index)=>stem+'-anexo-'+(index+1)+'.pdf'),
    bundle:count>1 ? stem+'-con-anexo.pdf' : '',
  };
}

function replaceCatalog(root, catalog) {
  fs.writeFileSync(path.join(root,catalogFile),JSON.stringify(catalog,null,2)+'\n');
}

function publish(root, record, bytes, python = process.env.PYTHON || 'python') {
  validate(record);
  if (!Array.isArray(bytes) || bytes.length<1 || bytes.length>11 ||
      bytes.some(file=>!Buffer.isBuffer(file)||file.subarray(0,5).toString()!=='%PDF-')) {
    throw Error('Se requiere el PDF oficial y los anexos seleccionados.');
  }
  const files = publicationFiles(record,bytes.length);
  const catalog = JSON.parse(fs.readFileSync(path.join(root,catalogFile),'utf8'));
  if (catalog.actos.some(item=>item.id===record.id||item.code===record.code) ||
      [files.page,files.pdf,files.bundle,...files.annexes].filter(Boolean).some(file=>fs.existsSync(path.join(root,file)))) {
    throw Error('La resolución ya figura en el portal.');
  }
  fs.mkdirSync(path.dirname(path.join(root,files.pdf)),{recursive:true});
  for (const [index,file] of [files.pdf,...files.annexes].entries()) {
    fs.writeFileSync(path.join(root,file),bytes[index],{flag:'wx'});
  }
  const item = {...record,pdf:files.pdf};
  if (files.bundle) {
    execFileSync(python,[path.join(root,'scripts','unir-publicacion.py'),files.bundle,files.pdf,...files.annexes],{cwd:root});
    if (fs.statSync(path.join(root,files.bundle)).size>95*1024*1024) throw Error('El PDF conjunto supera el tamaño permitido en GitHub.');
    item.bundle = files.bundle;
    item.annexes = files.annexes;
  }
  catalog.actos.push(item);
  if (catalog.retiradas) catalog.retiradas = catalog.retiradas.filter(code=>code!==record.code);
  replaceCatalog(root,catalog);
  return [files.page,files.pdf,files.bundle,...files.annexes].filter(Boolean);
}

function withdraw(root, record) {
  validate(record);
  const catalog = JSON.parse(fs.readFileSync(path.join(root,catalogFile),'utf8'));
  const existing = catalog.actos.find(item=>item.code===record.code && item.id===record.id);
  const files = publicationFiles(record,(existing?.annexes?.length||0)+1);
  if (!existing || existing.pdf!==files.pdf || (existing.bundle||'')!==files.bundle ||
      JSON.stringify(existing.annexes||[])!==JSON.stringify(files.annexes)) {
    throw Error('La ficha no pertenece a una publicación gestionada desde el SGD.');
  }
  const removed = [files.page,files.pdf,files.bundle,...files.annexes].filter(Boolean);
  for (const file of removed) fs.unlinkSync(path.join(root,file));
  catalog.actos = catalog.actos.filter(item=>item!==existing);
  catalog.retiradas = [...new Set([...(catalog.retiradas||[]),record.code])];
  replaceCatalog(root,catalog);
  return removed;
}

async function run() {
  const root = path.resolve(__dirname,'..'), job = process.env.ALTUM_PORTAL_JOB;
  const key = process.env.ALTUM_PORTAL_WORKER_KEY;
  const endpoint = process.env.ALTUM_PORTAL_ENDPOINT;
  if (!/^[a-f0-9-]{36}$/i.test(job||'') || !key || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint||'')) {
    throw Error('La conexión con el SGD no está configurada.');
  }
  const worker = async (action, fields={}) => {
    const result = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({key,job,action,...fields}),signal:AbortSignal.timeout(45000)});
    if (!result.ok) throw Error('El SGD no respondió a la operación.');
    const data = await result.json();
    if (!data.ok) throw Error('El SGD rechazó la operación.');
    return data;
  };
  const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
  let commit = '';
  try {
    const context = await worker('prepare');
    if (context.done) return;
    const {record,operation,gitToken} = context;
    validate(record);
    if (typeof gitToken!=='string'||!gitToken||operation!=='PUBLICAR'&&operation!=='RETIRAR') throw Error('Operación de publicación inválida.');
    process.stdout.write('::add-mask::'+gitToken+'\n');
    const github = async (resource, method='GET', body) => {
      const response = await fetch('https://api.github.com/repos/'+repository+resource,{
        method,headers:{Authorization:'Bearer '+gitToken,Accept:'application/vnd.github+json','Content-Type':'application/json',
          'X-GitHub-Api-Version':'2022-11-28'},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(60000),
      });
      if (!response.ok) throw Error('GitHub devolvió el estado '+response.status+'.');
      return response.json();
    };
    const withdrawal = operation==='RETIRAR';
    const apply = (data) => withdrawal ? withdraw(root,record) : publish(root,record,data);
    const tag = 'SGD-Publication: '+job;
    commit = git('log','-1','--format=%H','--fixed-strings','--grep='+tag);
    const files = publicationFiles(record,withdrawal?context.assetCount:context.files.length);
    let changed = [files.page,files.pdf,files.bundle,...files.annexes].filter(Boolean);
    if (!commit) {
      const bytes = [];
      if (!withdrawal) {
        for (const [index,file] of context.files.entries()) {
          const content = Buffer.from((await worker('file',{index})).base64,'base64');
          if (sha256(content)!==file.hash) throw Error('El PDF no coincide con la versión oficial.');
          bytes.push(content);
        }
      }
      changed = apply(bytes);
      for (const args of [[],['--check']]) {
        execFileSync(process.execPath,[path.join(root,'scripts/build-institucional.cjs'),...args],{cwd:root,stdio:'inherit'});
      }
      git('add','--all','--','actos','documentos','data',catalogFile,'index.html','transparencia.html',
        'documentos-gestion.html','proyectos-resolutivos.html','funcionarios','informacion-institucional.html','sitemap.xml','sitemap.txt');
      const parent = git('rev-parse','HEAD');
      const current = await github('/git/ref/heads/main');
      if (current.object.sha!==parent) throw Error('El catálogo cambió durante el trámite. Reintenta la publicación.');
      const baseTree = git('rev-parse','HEAD^{tree}'), tree = [];
      for (const file of git('diff','--cached','--name-only').split('\n').filter(Boolean)) {
        const local = path.join(root,file);
        const sha = fs.existsSync(local)?(await github('/git/blobs','POST',{content:fs.readFileSync(local).toString('base64'),encoding:'base64'})).sha:null;
        tree.push({path:file,mode:'100644',type:'blob',sha});
      }
      if (!tree.length) throw Error('El catálogo no registró cambios.');
      const result = await github('/git/trees','POST',{base_tree:baseTree,tree});
      const staged = await github('/git/commits','POST',{message:'Actualizar documentos legales\n\n'+tag,tree:result.sha,parents:[parent]});
      if (!withdrawal) await worker('review');
      await github('/git/refs/heads/main','PATCH',{sha:staged.sha,force:false});
      commit = staged.sha;
    }
    const expected = changed.map(file=>[file,withdrawal?'':sha256(fs.readFileSync(path.join(root,file)))]);
    await confirmPages(record.id,expected,commit,withdrawal);
    await worker('finish',{success:true,commit});
  } catch (error) {
    await worker('finish',{success:false,commit}).catch(()=>{});
    throw error;
  }
}

async function confirmPages(id,files,commit,withdrawal) {
  for (let attempt=0;attempt<30;attempt++) {
    const read = file => fetch(publicBase+file+'?revision='+commit+'&check='+attempt,{cache:'no-store',signal:AbortSignal.timeout(15000)});
    try {
      const map = await read('sitemap.xml');
      const inSitemap = (await map.text()).includes(publicBase+'actos/'+id+'.html');
      if (map.ok && inSitemap!==withdrawal) {
        const states = await Promise.all(files.map(async([file,hash])=>{
          const res = await read(file);
          return withdrawal ? res.status===404||res.status===410 : res.ok&&sha256(Buffer.from(await res.arrayBuffer()))===hash;
        }));
        if(states.every(Boolean))return;
      }
    } catch (_) {}
    await new Promise(resolve=>setTimeout(resolve,8000));
  }
  throw Error('GitHub recibió la actualización. Todavía no se confirmó su visibilidad en el portal.');
}

module.exports = {publish,withdraw};
if (require.main===module) run().catch(error=>{console.error(error.message);process.exitCode=1;});
