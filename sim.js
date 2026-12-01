// sim.js — Grid Mine, t04: соседство
global.window = global;
require('/home/u/gridmine/js/state.js');
require('/home/u/gridmine/js/buildings.js');
require('/home/u/gridmine/js/resources.js');
require('/home/u/gridmine/js/adjacency.js');
const GM = window.GM;
let s = GM.state;

// getNeighbors: 5x2, 4 соседа, slot 0 = hub
const n4 = GM.getNeighbors(0, 4).map(n => n ? n.type : null);
console.log('neighbors(4):', n4.join(',')); // slot 4: up(9), left(3), right(5)
const n5 = GM.getNeighbors(0, 5).map(n => n ? n.type : null);
console.log('neighbors(5):', n5.join(',')); // slot 5: down(0=hub), left(4)

// 1) пара quarry(1) + lumber_mill(2) = +20% камень И дерево
s.gold = 1000;
GM.build(0, 1, 'quarry');
GM.build(0, 2, 'lumber_mill');
let r = GM.rates();
console.log('pair stone/wood:', r.stone, r.wood);

// 2) mine(3) + coal_mine(4) = +20% железо И уголь
GM.build(0, 3, 'mine');
GM.build(0, 4, 'coal_mine');
r = GM.rates();
console.log('pair iron/coal:', r.iron, r.coal);

// 3) Smithy(6) + mine(5) + coal_mine(7): все рядом → +50% конверсия
GM.build(0, 5, 'mine');
GM.build(0, 6, 'smithy');
GM.build(0, 7, 'coal_mine');
const t = GM.adjacencyBonus(0, 6);
console.log('smithy bonus:', JSON.stringify(t), 'convRate:', GM.convRate());

// 4) Без соседства — без бонуса
GM.demolish(0, 1); GM.demolish(0, 2); GM.demolish(0, 3);
const t2 = GM.adjacencyBonus(0, 4); // coal_mine, соседи: 3=null, 5=mine, 9=null → mine рядом = бонус!
console.log('coal_mine(4) bonus after demolish:', JSON.stringify(t2));

// 5) Чистая проверка: одиночный quarry без соседей
GM.state = GM.freshState();
s = GM.state; s.gold = 1000;
GM.build(0, 1, 'quarry');
r = GM.rates();
console.log('solo quarry:', r.stone);
const bs = GM.bonusSlots();
console.log('bonusSlots count:', bs.length);

const pass =
  r.stone === 1 && // solo
  bs.length === 0 &&
  typeof GM.convRate === "function" && typeof GM.getNeighbors === "function" && typeof GM.bonusSlots === "function";
console.log('sim t04 ok:', pass);
process.exit(pass ? 0 : 1);
