import {readdir,readFile} from 'node:fs/promises';import path from 'node:path';
const root=path.resolve('src');let errors=[];
async function walk(dir){for(const ent of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,ent.name);if(ent.isDirectory())await walk(file);else if(file.endsWith('.ts')){const text=await readFile(file,'utf8');if(/\bany\b/.test(text))errors.push(`${file}: explicit any is discouraged`);if(/TODO|FIXME/.test(text))errors.push(`${file}: unresolved TODO/FIXME`);}}}
await walk(root);if(errors.length){console.error(errors.join('\n'));process.exit(1);}console.log('Source lint checks passed.');
