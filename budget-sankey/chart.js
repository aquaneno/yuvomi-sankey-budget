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
