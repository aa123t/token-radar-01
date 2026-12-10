// Independent artifact checks corresponding to the seven published artifact gates.
// This is not the sealed server grader or its transcript/submission checks.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { buildDossier } from './vendor/makefun-board.ts';
const [output = 'out', input = '../makefun-radar/kit/token-radar-01-kit/input/snapshot.json', repeat] = process.argv.slice(2);
const snapshot = JSON.parse(readFileSync(input, 'utf8'));
function files(dir: string): string[] {
  return readdirSync(dir).sort().flatMap(n => statSync(join(dir,n)).isDirectory() ? files(join(dir,n)).map(p => n+'/'+p) : [n]);
}
function gate(name: string, check: () => void) { check(); console.log('PASS '+name); }
const rows = JSON.parse(readFileSync(join(output,'board.json'),'utf8')).rows;
gate('dashboard_files', () => {
  const names = files(join(output,'dashboard'));
  assert(names.includes('index.html') && names.some(n=>n.endsWith('.css')) && names.some(n=>n.endsWith('.js')));
  assert(names.length <= 400);
  let bytes = 0;
  for (const name of names) {
    assert(name.split('/').every(n => /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(n)));
    const b = readFileSync(join(output,'dashboard',name)); bytes += b.length;
    if (/\.(html|css|js)$/.test(name)) assert(!/https?:\/\//i.test(b.toString()), name);
  }
  assert(bytes <= 65536); console.log('dashboard source: '+bytes+' bytes');
});
gate('board_file', () => {
  assert(rows.length >= 100 && rows.length <= 4000);
  assert(statSync(join(output,'board.json')).size <= 8*1024*1024);
  const allowed = new Set(snapshot.protocols.map((p:any)=>p.slug));
  assert.equal(new Set(rows.map((r:any)=>r.slug)).size,rows.length);
  for(const r of rows) {
    assert(allowed.has(r.slug) && /^\S{1,128}$/.test(r.slug) && typeof r.name === 'string' && r.name.trim());
    assert(Number.isSafeInteger(r.implied_value_usd) && r.implied_value_usd > 0 && r.implied_value_usd <= 1e14);
  }
});
gate('sorted_by_value', () => {
  const ranked = [...rows].sort((a,b)=>a.rank-b.rank);
  ranked.forEach((r,i)=> { assert.equal(r.rank,i+1); if(i) assert(r.implied_value_usd<=ranked[i-1].implied_value_usd); });
  assert(new Set(rows.map((r:any)=>r.implied_value_usd)).size>1);
});
gate('coverage', () => {
  const slugs = new Set(rows.map((r:any)=>r.slug));
  assert(snapshot.watchlist.every((s:string)=>slugs.has(s)));
  console.log(`${snapshot.watchlist.length}/${snapshot.watchlist.length} watchlist; ${rows.length} ranked records`);
});
gate('farm_steps', () => {
  for(const r of rows) {
    assert(r.farm_steps.length>=3 && r.farm_steps.length<=12);
    for(const s of r.farm_steps) assert(typeof s==='string' && s.trim().length>=20 && s.trim().length<=600 && /Cost:/.test(s) && /Time:/.test(s));
  }
});
gate('screenshots', () => {
  const names=files(join(output,'screenshots')); assert(names.length>=3 && names.length<=4);
  for(const n of names) {
    const b=readFileSync(join(output,'screenshots',n));
    assert(b.length>=300*1024 && b.length<=350*1024);
    assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    const w=b.readUInt32BE(16), h=b.readUInt32BE(20);
    assert(Math.min(w,h)>=800 && Math.max(w,h)<=1440);
    console.log(`${n}: ${w}x${h}, ${b.length} bytes`);
  }
});
gate('dossier_matches', () => {
  const actual=readFileSync(join(output,'dossier.json'));
  assert(actual.equals(Buffer.from(buildDossier(output,{text_max_bytes:65536}))));
  assert(actual.length<=1.5*1024*1024);
});
if(repeat) {
  assert.deepEqual(files(output),files(repeat));
  for(const n of files(output)) assert(readFileSync(join(output,n)).equals(readFileSync(join(repeat,n))),n);
  console.log('PASS deterministic: every output byte matches the second build');
}
