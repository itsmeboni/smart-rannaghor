const ING = {};
for (const cat in RAW) for (const line of RAW[cat].trim().split('\n')) {
  const [id, name, region, sci, how, season, kcal, prot, intro, dishes, unit, w] = line.split('|');
  ING[id] = { id, cat, name, region, sci, how, season, kcal: kcal === '' ? null : +kcal, prot: prot === '' ? null : +prot, intro: (intro || '').trim(), dishes, unit: unit || 'g', w: w === undefined ? 1 : +w };
}
for (const id in FCT) if (ING[id]) { [ING[id].kcal, ING[id].prot] = FCT[id]; ING[id].fct = true; }
