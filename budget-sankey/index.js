import { api } from '/api.js';
import { esc } from '/utils/html.js';
import { aggregate } from './flows.js';
import { chart, hierarchy } from './chart.js';

export async function render(container,{signal}) {
  const now=new Date();
  const current=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  container.innerHTML=`
    <div class="page-toolbar"><h1 class="page-toolbar__title">Budget-Sankey</h1></div>
    <div class="app-page__body"><section class="page-section page-measure bs-root">
      <div class="bs-controls">
        <label>Monat<input name="month" type="month" required value="${current}"></label>
        <label hidden>Ansicht<select name="scope"><option value="mine">Mein Budget</option><option value="household">Haushalt</option></select></label>
        <label>Konto<select name="account"></select></label>
        <label>Gliederung<select name="level"><option value="main">Kategorien</option><option value="sub">Unterkategorien</option><option value="tree">3 Stufen · Ausgaben</option><option value="income">3 Stufen · Einnahmen</option></select></label>
        <button type="button">Aktualisieren</button>
      </div>
      <label class="bs-switch"><input name="pending" type="checkbox"> Erwartete Zahlungen einbeziehen</label>
      <div role="status"></div><div class="bs-result"></div>
    </section></div>`;
  const el=q=>container.querySelector('.bs-root '+q);
  const month=el('[name=month]'), scope=el('[name=scope]'), account=el('[name=account]');
  const level=el('[name=level]'), pending=el('[name=pending]');
  const status=el('[role=status]'), result=el('.bs-result');
  let generation=0, snapshot=null, draw=null, previousWidth=0;
  const observer=new ResizeObserver(()=>{
    if(draw && previousWidth!==result.clientWidth) draw();
  });
  observer.observe(result);
  signal.addEventListener('abort',()=>{observer.disconnect();snapshot=null;draw=null;},{once:true});

  function update() {
    if (!snapshot || signal.aborted) return;
    draw=null;
    const {rows,categories,omitted}=snapshot;
    const selected=account.value;
    const currency=account.selectedOptions[0].dataset.currency;
    const fmt=new Intl.NumberFormat('de-DE',{style:'currency',currency,minimumFractionDigits:2,
      maximumFractionDigits:Math.max(2,new Intl.NumberFormat('de',{style:'currency',currency}).resolvedOptions().maximumFractionDigits)});
    const factor=10**fmt.resolvedOptions().maximumFractionDigits;
    const money=n=>fmt.format(n/factor);
    const filtered=rows.filter(r=>selected.startsWith('all-') ? r.unit===currency : String(r.account_id??'none')===selected);
    const model=aggregate(filtered,categories,factor,pending.checked);
    status.textContent=pending.checked && omitted ? 'Yuvomi konnte einige erwartete Abo-Zahlungen nicht einbeziehen.' : '';
    if (!model.volume) {
      result.textContent='Keine passenden Buchungen für diese Auswahl.';
      return;
    }
    const names=['Einnahmen','Ausgaben','Saldo'];
    const summaries=[...model.totals,model.balance].map((n,i)=>
      `<div>${names[i]}<strong class="${i===2 && n<0?'bs-negative':''}">${esc(money(n))}</strong></div>`).join('');
    const lists=model.groups.map((side,i)=>`<section><h3>${names[i]}</h3>
      ${side.filter(g=>!g.adjustment).map(g=>`<details>
        <summary><span>${esc(g.name)}</span><b>${esc(money(g.value))}</b></summary>
        ${g.subs.map(s=>`<div><span>${esc(s.name)}</span><span>${esc(money(s.value))}</span></div>`).join('')}
      </details>`).join('') || 'Keine Buchungen'}</section>`).join('');
    const tree=level.value==='tree' || level.value==='income';
    result.innerHTML=`<div class="bs-metrics">${summaries}</div>
      <div class="bs-plot ${tree?'bs-tree':''}" ${tree?'tabindex="0" role="region" aria-label="Dreistufige Ansicht"':''}></div>
      <p class="bs-hint" hidden>Zum Anzeigen aller drei Stufen seitlich wischen oder mit den Pfeiltasten scrollen.</p>
      <p>Die Bandbreite entspricht dem Betrag. Umbuchungen sind ausgeschlossen. Der Saldo gleicht die beiden Seiten aus.</p>
      <div class="bs-lists">${lists}</div>`;
    const plot=el('.bs-plot');
    draw=()=>{
      previousWidth=result.clientWidth;
      plot.innerHTML=tree
        ? hierarchy(model,money,plot.clientWidth,level.value==='income')
        : chart(model,money,level.value==='sub',plot.clientWidth);
      el('.bs-hint').hidden=!tree || plot.clientWidth>=760;
    };
    draw();
  }

  async function load() {
    const id=++generation;
    el(".bs-warning")?.remove();
    draw=null;
    snapshot=null;
    result.replaceChildren();
    account.disabled=true;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month.value)) {
      status.textContent='Bitte einen Monat wählen.';
      return;
    }
    status.textContent='Buchungen werden geladen …';
    const get=path=>api.get(path,{signal});
    try {
      const {permissions}=await get('/auth/me');
      if(signal.aborted || id!==generation) return;
      if(!['budget','ext:budget-sankey'].every(key=>['read','write'].includes(permissions?.modules?.[key]))) {
        account.replaceChildren();
        status.textContent='Für Budget und Budget-Sankey sind Leserechte erforderlich.';
        return;
      }
      const [prefs,cats,accounts]=await Promise.all([
        get('/preferences'),get('/budget/categories?lang=de'),get('/budget/accounts?include_archived=1')
      ]);
      if(signal.aborted || id!==generation) return;
      const personal=prefs.data.budget_mode==='personal';
      scope.parentElement.hidden=!personal;
      const response=await get('/budget?month='+month.value+(personal?'&scope='+scope.value:''));
      if(signal.aborted || id!==generation) return;
      const base=prefs.data.currency||'EUR';
      const units=new Map(accounts.data.accounts.map(a=>[String(a.id),a.currency||base]));
      const rows=response.data.map(r=>({...r,unit:r.account_id==null ? base : units.get(String(r.account_id))}));
      const previous=account.value;
      account.replaceChildren();
      function option(value,label,unit) {
        const node=new Option(label,value);
        node.dataset.currency=unit;
        account.add(node);
      }
      const currencies=new Set([base,...units.values()]);
      for(const unit of currencies) option('all-'+unit,'Alle Konten · '+unit,unit);
      for(const a of accounts.data.accounts) option(String(a.id),a.name+(a.archived?' (archiviert)':''),a.currency||base);
      option('none','Ohne Konto',base);
      if([...account.options].some(o=>o.value===previous)) account.value=previous;
      account.disabled=false;
      snapshot={rows,categories:cats.data,omitted:response.meta?.expected_omitted};
      update();
      if(rows.some(r=>!r.unit)) {
        const note=document.createElement('p');
        note.textContent='Buchungen mit unbekanntem Konto sind wegen unklarer Währung ausgeschlossen.';
        result.before(note);
        note.className='bs-warning';
      }
    } catch(error) {
      if(signal.aborted || id!==generation) return;
      snapshot=null;
      result.replaceChildren();
      account.replaceChildren();
      status.textContent='Budgetdaten konnten nicht geladen werden. Bitte Rechte und Verbindung prüfen und erneut aktualisieren.';
    }
  }
  for(const node of [scope,month,el('button')]) node.addEventListener(node===el('button')?'click':'change',load,{signal});
  for(const node of [account,level,pending]) node.addEventListener('change',update,{signal});
  await load();
}
