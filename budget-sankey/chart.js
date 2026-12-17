import { esc } from '/utils/html.js';

const palette = [
  ['#118578','#308eb0','#586dc5','#559641','#8264b5'],
  ['#536ac6','#c77727','#a35c9c','#19899f','#9b8040','#727ab0']
];

// Place each ribbon against the same central bar. Gaps affect only the outer edges.
export function chart(model, money, detailed, width) {
  const compact = width < 600;
  const w = Math.max(328, Math.floor(width));
  const edge = Math.floor(Math.min(235,w*(compact ? .31 : .245)));
  const mid = Math.floor(w/2);
  const columns = model.groups.map((groups,side) => groups.flatMap((g,i) => {
    const color = g.adjustment ? (side ? '#118578' : '#c64953') : palette[side][i%palette[side].length];
    return (detailed && g.subs.length ? g.subs : [g]).map(item => ({
      ...item,color, title:item===g ? g.name : item.name+' · '+g.name
    }));
  }));
  const span = compact ? 174 : 232;
  const height = r => span*r.value/model.volume;
  const space = r => Math.max(height(r),compact ? 46 : 52);
  const size = col => col.reduce((n,r) => n+space(r)+8,0);
  const h = Math.ceil(Math.max(...columns.map(size)))+12;
  let svg = '';
  columns.forEach((col,side) => {
    const x = side ? w-edge : edge, end = mid+(side ? 5 : -5);
    const tx = x+(side ? 12 : -12);
    let offset = (h-size(col))/2, target=(h-span)/2;
    for (const r of col) {
      const t = height(r), center = offset+space(r)/2+4, top = center-t/2;
      const bend = (x+end)/2;
      const path = 'M'+x+' '+top+' C'+bend+' '+top+' '+bend+' '+target+' '+end+' '+target+
        ' v'+t+' C'+bend+' '+(target+t)+' '+bend+' '+(top+t)+' '+x+' '+(top+t)+' Z';
      const max = Math.floor((edge-15)/(compact ? 6.8 : 7.6));
      const chars = Array.from(r.title);
      const short = chars.length>max ? chars.slice(0,max-1).join('')+'…' : r.title;
      const amount = money(r.value);
      function fit(str) {
        return str.length*(compact ? 6.8 : 7.6)>edge-14 ? 'textLength="'+(edge-14)+'" lengthAdjust="spacingAndGlyphs"' : '';
      }
      svg += `<g class="bs-flow"><title>${esc(r.title+' · '+amount)}</title>
        <path d="${path}" fill="${r.color}"/>
        <rect x="${x-(side?0:6)}" y="${top}" width="6" height="${t}" fill="${r.color}"/>
        <text x="${tx}" y="${center-3}" text-anchor="${side?'start':'end'}" font-size="${compact?11:13}" fill="currentColor">
          <tspan ${fit(short)}>${esc(short)}</tspan>
          <tspan x="${tx}" dy="17" font-weight="650" ${fit(amount)}>${esc(amount)}</tspan>
        </text></g>`;
      target+=t;
      offset+=space(r)+8;
    }
  });
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Geldfluss von Einnahmen zu Ausgaben. Alle Werte stehen unter dem Diagramm.">${svg}
    <rect x="${mid-5}" y="${(h-span)/2}" width="10" height="${span}" rx="3" fill="currentColor" opacity=".8"/></svg>`;
}

// The two sides meet at a common cross-section. No income is assigned
// to a specific expense. Only real parent-child relationships branch out.
export function hierarchy(model, money, width, income = false) {
  const w = Math.max(760, Math.floor(width));
  const x = n => income ? w-n : n;
  const edge = Math.min(215, Math.round(w*.195));
  const left = Math.round(w*.52)-edge/2, right = left+edge;
  const joint = (edge+left)/2;
  const span = 220;
  const height = item => span*item.value/model.volume;
  const row = item => Math.max(48,height(item)+10);
  const sum = (items,fn) => items.reduce((total,item)=>total+fn(item),0);
  const block = g => Math.max(row(g),sum(g.subs,row))+12;
  const sources = model.groups[income ? 1 : 0];
  const parents = model.groups[income ? 0 : 1];
  const a = sum(sources,row), b = sum(parents,block);
  const h = Math.ceil(Math.max(a,b))+58;
  const middle = (h+34)/2;
  const color = (g,i,side) => g.adjustment ? (side ? '#118578' : '#c64953') : palette[side][i%palette[side].length];
  function ribbon(start,y,end,z,t) {
    const m=x((start+end)/2);
    return `<path d="M${x(start)} ${y} C${m} ${y} ${m} ${z} ${x(end)} ${z} v${t} C${m} ${z+t} ${m} ${y+t} ${x(start)} ${y+t} Z"/>`;
  }
  function bar(pos,y,t) {
    return `<rect x="${x(pos)-3}" y="${y}" width="6" height="${t}"/>`;
  }
  function label(item,pos,cy,anchor='middle') {
    const limit=Math.floor((edge-22)/7.6);
    const chars=Array.from(item.name);
    const name=chars.length>limit ? chars.slice(0,limit-1).join('')+'…' : item.name;
    return `<text fill="currentColor" text-anchor="${anchor}" font-size="13">
      <tspan x="${x(pos)}" y="${cy-3}">${esc(name)}</tspan>
      <tspan x="${x(pos)}" y="${cy+15}" font-weight="650">${esc(money(item.value))}</tspan></text>`;
  }
  function flow(item,c,body,prefix='') {
    return `<g class="bs-flow" fill="${c}"><title>${esc(prefix+item.name+' · '+money(item.value))}</title>${body}</g>`;
  }
  const headers = income ? ['Ausgaben','Einnahmekategorien','Unterkategorien'] : ['Einnahmen','Ausgabenkategorien','Unterkategorien'];
  let svg=[edge/2,(left+right)/2,w-edge/2].map((pos,i)=>
    `<text x="${x(pos)}" y="23" text-anchor="middle" fill="currentColor" font-weight="650" font-size="14">${headers[i]}</text>`).join('');
  let cursor=middle-a/2, offset=middle-span/2;
  sources.forEach((g,i)=>{
    const t=height(g), cy=cursor+row(g)/2, y=cy-t/2;
    svg+=flow(g,color(g,i,income?1:0),ribbon(edge,y,joint,offset,t)+bar(edge,y,t)+label(g,edge-12,cy,income?'start':'end'));
    cursor+=row(g);
    offset+=t;
  });
  cursor=middle-b/2;
  offset=middle-span/2;
  parents.forEach((g,i)=>{
    const t=height(g), cy=cursor+block(g)/2, y=cy-t/2;
    const c=color(g,i,income?0:1);
    svg+=flow(g,c,ribbon(joint,offset,left,y,t)+bar(left,y,t)+
      `<rect x="${Math.min(x(left),x(right))}" y="${cy-Math.max(44,t)/2}" width="${edge}" height="${Math.max(44,t)}" rx="6" opacity=".09"/>`+
      label(g,(left+right)/2,cy)+(g.adjustment?'':bar(right,y,t)));
    let subY=cy-sum(g.subs,row)/2, branch=y;
    for(const sub of g.subs) {
      const thickness=height(sub), center=subY+row(sub)/2, top=center-thickness/2;
      svg+=flow(sub,c,ribbon(right,branch,w-edge,top,thickness)+bar(w-edge,top,thickness)+
        label(sub,w-edge+12,center,income?'end':'start'),g.name+' / ');
      subY+=row(sub);
      branch+=thickness;
    }
    cursor+=block(g);
    offset+=t;
  });
  svg+=`<rect x="${x(joint)-3}" y="${middle-span/2}" width="6" height="${span}" fill="currentColor" opacity=".8"><title>Gemeinsames Budget</title></rect>`;
  if(income) headers.reverse();
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${headers.join(' → ')}. Beträge in der Liste darunter.">${svg}</svg>`;
}
