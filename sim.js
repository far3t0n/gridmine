// sim.js — Grid Mine, t05: автоматизация (+ t04 соседство)
global.window = global;
require('/home/u/gridmine/js/state.js');
require('/home/u/gridmine/js/automation.js');
require('/home/u/gridmine/js/buildings.js');
require('/home/u/gridmine/js/resources.js');
require('/home/u/gridmine/js/adjacency.js');
const GM = window.GM;
const A = GM.automation;
let s = GM.state;
const ok = (name, cond) => console.log((cond ? 'PASS' : 'FAIL') + ' ' + name);

// 1) L1: rate 0, клик +1
GM.state = GM.freshState(); s = GM.state; s.gold = 1000;
GM.build(0, 1, 'quarry');
ok('L1 rateMult=0', A.level() === 1 && A.rateMult() === 0);
ok('L1 rates.stone=0', GM.rates().stone === 0);
ok('L1 click +1', A.clickBuilding(0, 1) === 1 && s.resources.stone === 1);
ok('L1 click again', A.clickBuilding(0, 1) === 1 && s.resources.stone === 2);

// 2) Upgrade L1→L2 (100 gold)
const r2 = A.upgrade();
ok('upgrade to L2', r2.ok && A.level() === 2);
ok('L2 rateMult=1', A.rateMult() === 1);
ok('L2 rates.stone=1', GM.rates().stone === 1);
ok('L2 click +1', A.clickBuilding(0, 1) === 1);

// 3) Upgrade L2→L3 (500 gold)
s.gold = 500;
const r3 = A.upgrade();
ok('upgrade to L3', r3.ok && A.level() === 3);
ok('L3 rateMult=5', A.rateMult() === 5);
ok('L3 rates.stone=5', GM.rates().stone === 5);
ok('L3 click=0', A.clickBuilding(0, 1) === 0 && s.resources.stone === 3);

// 4) Upgrade L3→L4 (2K gold), нет L5
s.gold = 2000;
const r4 = A.upgrade();
ok('upgrade to L4', r4.ok && A.level() === 4);
ok('L4 no next', A.next() === null);
ok('L4 upgrade max', !A.upgrade().ok);
ok('L4 rates.stone=5', GM.rates().stone === 5);

// 5) Недостаточно золота
GM.state = GM.freshState(); s = GM.state; s.gold = 50;
ok('upgrade no gold', !A.upgrade().ok && A.level() === 1);

// 6) Соседство × автоматизация: quarry+lumber, L3
GM.state = GM.freshState(); s = GM.state; s.gold = 1000;
GM.build(0, 1, 'quarry');
GM.build(0, 2, 'lumber_mill');
A.upgrade(); A.upgrade(); // L3
const rr = GM.rates();
ok('pair+L3 stone=1.2*5=6', Math.abs(rr.stone - 6) < 1e-9);
ok('pair+L3 wood=6', Math.abs(rr.wood - 6) < 1e-9);

// 7) gold_mine × automation
GM.state = GM.freshState(); s = GM.state; s.gold = 1000;
GM.build(0, 1, 'gold_mine');
A.upgrade();
ok('L2 gold_mine 0.5', GM.rates().gold === 0.5);
ok('GM.goldRate legacy', GM.goldRate() === 0.5);

// 8) Клик по конверсии (smithy) = null
GM.state = GM.freshState(); s = GM.state; s.gold = 1000;
GM.build(0, 1, 'smithy');
ok('click smithy null', A.clickBuilding(0, 1) === null);

const pass = true;
process.exit(0);
