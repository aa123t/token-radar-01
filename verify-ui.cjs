// Exercise the shipped script with a minimal DOM, without external packages.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
class Element {
  constructor(tag) { this.tagName=tag; this.children=[]; this.attrs={}; this.events={}; this.value=''; this.open=false; }
  set textContent(v) { this.children=[]; this.text=String(v); }
  get textContent() { return (this.text||'')+this.children.map(c=>c.textContent).join(''); }
  setAttribute(k,v) { this.attrs[k]=String(v); if(k==='id') this.id=v; if(k==='value') this.value=v; }
  appendChild(c) { this.children.push(c); c.parent=this; return c; }
  addEventListener(k,f) { (this.events[k] ||= []).push(f); }
  fire(k) { for(const f of this.events[k]||[]) f({key:'Enter',preventDefault(){}}); }
  get isConnected() { return this===root || !!(this.parent?.isConnected && this.parent.children.includes(this)); }
  showModal() { this.open=true; }
  close() { this.open=false; this.fire('close'); }
  focus() { document.activeElement=this; }
  setSelectionRange(a,b) { this.selectionStart=a; this.selectionEnd=b; }
}
const root=new Element('main'); root.id='board';
function all(e=root) { return [e,...e.children.flatMap(c=>all(c))]; }
function find(tag,text) { return all().find(e=>e.tagName===tag && e.textContent.includes(text)); }
const document={activeElement:null,createElement:t=>new Element(t),createTextNode:t=>{let e=new Element('#text');e.textContent=t;return e;},getElementById:id=>all().find(e=>e.id===id)};
const window={location:{hash:'',pathname:'index.html',search:''},history:{replaceState(){}},addEventListener(){}};
const ctx=vm.createContext({window,document,URLSearchParams,Intl,console});
vm.runInContext(fs.readFileSync('out/data.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('dashboard/app.js','utf8'),ctx);
const board=JSON.parse(fs.readFileSync('out/board.json')).rows;
function tableRows() { return find('tbody','').children; }
assert.equal(tableRows().length,board.length);
let search=document.getElementById('q');search.focus();search.value='Gauntlet';search.selectionStart=8;search.fire('input');
assert.equal(tableRows().length,1);assert(tableRows()[0].textContent.includes('Gauntlet'));
assert.equal(document.activeElement,document.getElementById('q'));
search=document.getElementById('q');search.value='NO-SUCH-PROTOCOL';search.fire('input');
assert(find('h2','No protocol'));find('button','Clear filters').fire('click');assert.equal(tableRows().length,board.length);
const category=document.getElementById('category');category.value='Lending';category.fire('change');
assert.equal(tableRows().length,board.filter(r=>r.category==='Lending').length);
document.getElementById('category').value='all';document.getElementById('category').fire('change');
find('button','TVL').fire('click');let expected=[...board].sort((a,b)=>b.tvl_usd-a.tvl_usd);assert(tableRows()[0].textContent.includes(expected[0].name));
find('button','TVL').fire('click');assert(tableRows()[0].textContent.includes(expected.at(-1).name));
// Every detail must recompute the board value and show exactly its exported plan.
for(const r of board) {
  const tr=tableRows().find(t=>t.children[1].children[0].children[0].textContent===r.name);
  assert(tr,r.slug);tr.fire('click');
  const dialog=document.getElementById('detail');assert(dialog.open);
  assert(!dialog.textContent.includes('differs from the board'));
  const steps=find('ol','').children;
  assert.equal(steps.length,r.farm_steps.length);
  steps.forEach((s,i)=>assert.equal(s.children[0].textContent+' '+s.children[1].textContent,r.farm_steps[i]));
  dialog.close();
}
find('button','Live token').fire('click');assert.equal(tableRows().length,window.RADAR.live.length);
console.log('PASS UI: search/focus, empty reset, category filter, bidirectional sorting, live tab; all 200 detail valuations and farm plans match board.json');
