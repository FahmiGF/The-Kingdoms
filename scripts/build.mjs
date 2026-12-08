import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=path.join(root,'dist');
await mkdir(output,{recursive:true});
const modelDirectory=path.join(root,'public/assets/models');
const manifests=await Promise.all(['manifest.json','realm/manifest.json'].map(async name=>
 JSON.parse(await readFile(path.join(modelDirectory,name),'utf8'))));
const models=new Set(manifests.flatMap(manifest=>Object.values(manifest)));
for(const file of models){
 const data=await readFile(path.join(root,'public/assets/models',file));
 if(data.toString('ascii',0,4)!=='glTF'||data.readUInt32LE(8)!==data.length)throw Error('Invalid model '+file);
}
for(const item of ['src','public','scripts/serve.mjs','scripts/multiplayer-server.mjs','scripts/multiplayer-rooms.mjs','node_modules/ws','scripts/browser-module.mjs','sandbox.html','sandbox-classic.html','docs/Final-Completion-Masterplan.md','docs/PRD-v0.7.md','docs/PRD-v0.8.md','docs/PRD-v0.9.md','docs/PRD-v1.0.md','docs/PRD-v1.1.md','docs/PRD-v1.2.md','docs/PRD-v1.3.md','docs/PRD-v1.4.md','docs/PRD-v1.5.md','docs/PRD-v1.6.md',
 'Start The Kingdoms.bat','how to start.txt','node_modules/three/examples/js/loaders/GLTFLoader.js','node_modules/three/examples/js/loaders/DRACOLoader.js','node_modules/three/examples/js/utils/SkeletonUtils.js','node_modules/three/examples/js/libs/draco/gltf','node_modules/three/LICENSE']){
 const target=path.join(output,item);
 await mkdir(path.dirname(target),{recursive:true});await cp(path.join(root,item),target,{recursive:true});
}
await writeFile(path.join(output,'package.json'),JSON.stringify({private:true,type:'module',scripts:{start:'node scripts/serve.mjs'}},null,2));
console.log('Built standalone runtime in dist with '+models.size+' validated models.');
