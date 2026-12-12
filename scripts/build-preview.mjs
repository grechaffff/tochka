// Rebuild the standalone preview with the installed React 18 dependencies.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
const require=createRequire(import.meta.url), root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const app=read('src/App.tsx').replace(/^import .*?;\n/gm,'').replace('export default class App','class App').replace(/export type/g,'type');
const out=ts.transpileModule(app,{compilerOptions:{target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.React,module:ts.ModuleKind.None},reportDiagnostics:true});
if(out.diagnostics?.some(x=>x.category===ts.DiagnosticCategory.Error))throw new Error('Preview transpilation failed');
const core=read('src/core.mjs').replace(/\bexport /g,'');
const lib=name=>readFileSync(resolve(dirname(require.resolve(name)),'umd',`${name}.production.min.js`),'utf8');
const html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Точка — карта бизнес-возможностей</title><style>'+read('src/styles.css')+'</style></head><body><div id="root"></div>'+[lib('react'),lib('react-dom'),core,out.outputText,'ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App));'].map(s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'</script>').join('')+'</body></html>';
mkdirSync(resolve(root,'preview'),{recursive:true});writeFileSync(resolve(root,'preview/index.html'),html);console.log('Preview rebuilt');
