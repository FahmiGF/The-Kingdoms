import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=path.join(root,'dist');
await mkdir(output,{recursive:true});
const manifest=JSON.parse(await readFile(path.join(root,'public/assets/models/manifest.json'),'utf8'));
for(const file of Object.values(manifest)){
 const data=await readFile(path.join(root,'public/assets/models',file));
 if(data.toString('ascii',0,4)!=='glTF'||data.readUInt32LE(8)!==data.length)throw Error('Invalid model '+file);
}
for(const item of ['src','public','scripts/serve.mjs','scripts/browser-module.mjs','sandbox.html','sandbox-classic.html','docs/PRD-v0.7.md','docs/PRD-v0.8.md','docs/PRD-v0.9.md','docs/PRD-v1.0.md','docs/PRD-v1.1.md','docs/PRD-v1.2.md','docs/PRD-v1.3.md','docs/PRD-v1.4.md',
 'node_modules/three/examples/js/loaders/GLTFLoader.js','node_modules/three/examples/js/loaders/DRACOLoader.js','node_modules/three/examples/js/utils/SkeletonUtils.js','node_modules/three/examples/js/libs/draco/gltf','node_modules/three/LICENSE']){
 const target=path.join(output,item);
 await mkdir(path.dirname(target),{recursive:true});await cp(path.join(root,item),target,{recursive:true});
}
await writeFile(path.join(output,'package.json'),JSON.stringify({private:true,type:'module',scripts:{start:'node scripts/serve.mjs'}},null,2));
console.log('Built standalone runtime in dist with '+Object.keys(manifest).length+' validated models.');
