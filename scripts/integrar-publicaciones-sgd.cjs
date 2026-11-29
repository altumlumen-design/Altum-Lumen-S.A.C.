const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function integrate(source, extension) {
  if (/\bfunction (?:doPost|sgdPortalWorkerResponse_)\s*\(/.test(source)) throw Error('Revisa las rutas de solicitudes ya instaladas.');
  const insert = (anchor, replacement) => {
    if (source.split(anchor).length!==2) throw Error('El código activo no coincide en '+anchor.trim());
    source=source.replace(anchor, replacement);
  };
  const authorized = ['getSgdPortalModuleSGD','listSgdPortalPublicationsSGD','getSgdPortalPublicationSGD',
    'suggestSgdPortalExtractSGD','requestSgdPortalPublicationSGD'];
  const table = '    listDocumentsSGD,';
  insert(table,table+'\n'+authorized.map(method=>'    '+method+',').join('\n'));
  const routes = "    internal.forEach(code=>{if(code===s.officeCode||!getOffice_(code))return;";
  insert(routes,"    if(resolutionType&&s.officeCode!=='OIII'&&!internal.includes('OIII')&&getOffice_('OIII')){\n"+
    "      internal.push('OIII');copyMap.OIII='COPIA';\n    }\n"+routes);
  source += '\nfunction doPost(e) { return sgdPortalWorkerResponse_(e); }\n'+extension+'\n';
  new vm.Script(source,{filename:'SGD con publicaciones'});
  return source;
}

module.exports = integrate;
if(require.main===module){
  const [input,output] = process.argv.slice(2);
  if(!input||!output||path.resolve(input)===path.resolve(output))throw Error('Indica el archivo activo y otro archivo de salida.');
  const extension=fs.readFileSync(path.join(__dirname,'../sgd-apps-script/PublicacionesPortal.gs'),'utf8');
  fs.writeFileSync(output,integrate(fs.readFileSync(input,'utf8'),extension),{flag:'wx'});
}
