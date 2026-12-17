// All arithmetic is in integer minor units, with one common scale per view.
export function aggregate(rows, categories, factor, includePending) {
  const lookup = new Map(categories.map(c => [c.key, c]));
  const sides = [new Map(), new Map()];
  const totals = [0, 0];
  const sorted = map => [...map.values()].sort((a,b) => b.value-a.value || a.name.localeCompare(b.name,'de'));
  for (const row of rows) {
    if (row.transfer_entry_id != null || (!includePending && Number(row.is_pending))) continue;
    const amount = Number(row.amount);
    const value = Math.round(Math.abs(amount) * factor);
    if (!Number.isSafeInteger(value)) throw new Error('Ungültiger Betrag');
    if (!value) continue;
    const side = amount < 0 ? 1 : 0;
    const hidden = row.details_hidden || row.category === '__private__';
    const key = hidden ? '__private__' : row.category;
    const cat = lookup.get(key);
    const name = hidden ? 'Privat' : cat?.label || cat?.name || key || 'Ohne Kategorie';
    const group = sides[side].get(key) || { name, value:0, subs:new Map() };
    const subKey = hidden ? null : row.subcategory || null;
    const sub = cat?.subcategories?.find(s => s.key === subKey);
    const part = group.subs.get(subKey) || {
      name: hidden ? 'Privat' : sub?.label || sub?.name || subKey || 'Ohne Unterkategorie', value:0
    };
    part.value += value;
    group.subs.set(subKey, part);
    group.value += value;
    sides[side].set(key,group);
    totals[side] += value;
    if (!Number.isSafeInteger(totals[side])) throw new Error('Summe zu groß');
  }
  const groups = sides.map(side => sorted(side).map(g => ({ ...g, subs:sorted(g.subs) })));
  const balance = totals[0]-totals[1];
  if (balance) groups[balance>0 ? 1 : 0].push({
    name: balance>0 ? 'Überschuss' : 'Fehlbetrag', value: Math.abs(balance), adjustment:true, subs:[]
  });
  return {groups, totals, balance, volume:Math.max(...totals)};
}
