global.window = global;
require('/home/u/gridmine/js/state.js');
require('/home/u/gridmine/js/buildings.js');
require('/home/u/gridmine/js/resources.js');
const GM = window.GM;
let s = GM.state;
// t03: resources содержит gold
console.log('res keys:', Object.keys(s.resources).join(','));
console.log('RESOURCES:', GM.RESOURCES.map(r => r.id).join(','));
s.gold = 1000;
GM.build(0, 1, 'quarry'); GM.build(0, 2, 'lumber_mill'); GM.build(0, 3, 'mine');
GM.build(0, 4, 'coal_mine'); GM.build(0, 5, 'gold_mine');
const r = GM.rates();
// эмуляция тика 10с — как в main.js#tick
for (let i = 0; i < 10; i++) {
  for (const res of GM.RESOURCES) {
    if (res.id === 'gold') s.gold += r.gold;
    else s.resources[res.id] += r[res.id];
  }
}
console.log('after 10s:', JSON.stringify(s.resources), 'gold:', Math.floor(s.gold));
// save/load roundtrip (localStorage stub)
global.localStorage = { _d: {}, setItem(k, v) { this._d[k] = v; }, getItem(k) { return this._d[k] || null; } };
GM.save();
const reloaded = JSON.parse(localStorage.getItem('gridmine_save_v1'));
console.log('saved res keys:', Object.keys(reloaded.resources).join(','));
console.log('sim ok:',
  Object.keys(s.resources).length === 5 &&
  r.stone === 1 && r.gold === 0.5 &&
  s.resources.iron === 10 &&
  s.resources.gold === 0 && // золото в s.gold, не в resources
  Math.floor(s.gold) === 885 &&
  GM.RESOURCES.length === 5);
