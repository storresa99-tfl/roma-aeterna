// Auditoria de formats i integritat. --write regenera l'inventari i les dimensions de presentació.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const paths = readdirSync('public', {recursive:true}).map(p=>p.replaceAll('\\','/')).filter(p=>/\.(webp|png|svg)$/i.test(p)).sort()
const dims = {}, seen = new Map(), rows = [], stats = {}
const check = (v, file)=>{if(!v)throw Error('Fitxer incorrecte: '+file)}
function measure(b,f) {
  const tag = i=>b.toString('ascii',i,i+4)
  if (f.endsWith('.svg')) return b.toString().match(/viewBox="0 0 (\d+) (\d+)"/).slice(1).map(Number)
  if (f.endsWith('.png')) {
    check(b.readUInt32BE(0)===0x89504e47 && tag(12)==='IHDR',f)
    return [b.readUInt32BE(16),b.readUInt32BE(20)]
  }
  check(tag(0)==='RIFF' && tag(8)==='WEBP' && b.readUInt32LE(4)+8===b.length,f)
  switch(tag(12)) {
    case 'VP8X':return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]
    case 'VP8L':return [1+(b.readUInt32LE(21)&16383),1+((b.readUInt32LE(21)>>>14)&16383)]
    case 'VP8 ':return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]
    default:throw Error(f)
  }
}
for(const f of paths) {
  const b=readFileSync('public/'+f), [w,h]=measure(b,f)
  check(w>0 && h>0,f)
  const hash=createHash('sha256').update(b).digest('hex')
  const k=f.replace(/^art\//,'').replace(/\.webp$/,'')
  const group=f.startsWith('art/') ? k.includes('/')?k.split('/')[0]:'buildings':'PWA'
  const g=stats[group]??={files:0,bytes:0}
  g.files++; g.bytes+=b.length
  if (f.endsWith('.webp') && !k.startsWith('map/')) dims[k]=[w,h]
  rows.push([f,w,h,b.length,hash,seen.get(hash)??''].join(','))
  seen.set(hash,f)
}
const updated={
 'src/ui/art/dimensions.ts':"// Generado por node scripts/audit-art.mjs --write\nexport const dimensions: Readonly<Record<string, readonly [number, number]>> = "+JSON.stringify(dims,null,2).replace(/\[\s+(\d+),\s+(\d+)\s+\]/g,'[$1, $2]')+'\n',
 'docs/INVENTARI-GRAFIC.csv':['fitxer,amplada,alcada,bytes,sha256,duplicat_de',...rows].join('\n')+'\n'
}
for(const [file,body] of Object.entries(updated)){
  if(process.argv.includes('--write'))writeFileSync(file,body)
  else if(readFileSync(file,'utf8')!==body)throw Error('Inventari desactualitzat: '+file)
}
console.table(stats)
console.log(paths.length,'fitxers,',paths.length-seen.size,'duplicats exactes')

