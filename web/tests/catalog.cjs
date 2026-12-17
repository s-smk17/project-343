const fs=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');
const path=require('node:path');
const src=fs.readFileSync('web/js/stops.js','utf8');
const stops=vm.runInNewContext(src+'\nSTOPS');
assert.equal(stops.length,new Set(stops.map(p=>p.num)).size);
const check=(relative)=>{const file=path.resolve(relative);assert(file.startsWith(process.cwd()+path.sep));assert(fs.statSync(file).size>1000,relative);};
for(const p of stops){assert(Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lng)&&Math.abs(p.lng)<=180);assert(typeof p.name==='string'&&p.name.length>0);for(const t of p.tracks)check(t.path);for(const photo of p.photos)check('pic/'+photo.file);}
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));for(const icon of manifest.icons){const bytes=fs.readFileSync(icon.src);assert.equal(bytes.subarray(1,4).toString(),'PNG');const [w,h]=icon.sizes.split('x').map(Number);assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);}
const html=fs.readFileSync('index.html','utf8');for(const m of html.matchAll(/<script src="\.\/([^"]+)"/g)){new vm.Script(fs.readFileSync(m[1].split('?')[0],'utf8'));}
new vm.Script(fs.readFileSync('sw.js','utf8'));
console.log('Catalog, file references, icon dimensions and JS syntax OK: '+stops.length+' points');
