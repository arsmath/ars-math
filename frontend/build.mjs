import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
import {build} from 'esbuild';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('../public/vendor/world',{recursive:true});
await mkdir('build-meta',{recursive:true});
for(const name of ['scene','glass','logo']){
 const result=await build({absWorkingDir:fileURLToPath(new URL('.',import.meta.url)),entryPoints:[`src/${name}.${name==='scene'?'tsx':'js'}`],outfile:`../public/vendor/world/${name}.js`,bundle:true,minify:true,format:'iife',target:'es2020',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},loader:{'.glsl':'text'},legalComments:'linked',metafile:true});
 await writeFile(`build-meta/${name}.json`,JSON.stringify(result.metafile));
 console.log(name,Object.values(result.metafile.outputs).reduce((n,x)=>n+x.bytes,0),'bytes');
}
await copyFile('vendor/LIQUID-LOGO-LICENSE.txt','../public/vendor/world/LIQUID-LOGO-LICENSE.txt');
