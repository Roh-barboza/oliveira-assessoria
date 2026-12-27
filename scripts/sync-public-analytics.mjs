// Regenerate only the embedded, public JS bytes and their content hashes.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const file=new URL('../server/analytics-overlay.mjs',import.meta.url);
const original=await readFile(file,'utf8');
const names=['site.js','premium-consular.js','curso-aire.js'];
const scripts={},versions={};
for(const name of names){
  const src=await readFile(new URL('../landing/'+name,import.meta.url),'utf8');
  scripts['/'+name]=src;
  versions['/'+name]=createHash('sha256').update(src).digest('hex').slice(0,12);
}
const serialize=obj=>'{'+Object.entries(obj).map(([k,v])=>JSON.stringify(k)+': '+JSON.stringify(v)).join(', ')+'}';
const pattern=/^const versions=.*;\r?\nconst scripts=.*;\r?\n/;
if(!pattern.test(original))throw Error('Formato do módulo de overlay inesperado.');
const generated=original.replace(pattern,()=> 'const versions='+serialize(versions)+';\nconst scripts='+serialize(scripts)+';\n');
if(process.argv.includes('--check')){
  if(original!==generated)throw Error('Módulo de overlay requer sincronização.');
}else if(original!==generated){await writeFile(file,generated);}
console.log('PINCIO · hashes verificados:',versions);
