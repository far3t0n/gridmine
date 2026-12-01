// sim.js — Grid Mine, t05: автоматизация (+ t04 соседство)
global.window = global;
require('/home/u/gridmine/js/state.js');
require('/home/u/gridmine/js/automation.js');
require('/home/u/gridmine/js/buildings.js');
require('/home/u/gridmine/js/resources.js');
require('/home/u/gridmine/js/adjacency.js');
require('/home/u/gridmine/js/conversion.js');
require('/home/u/gridmine/js/cells.js');
require('/home/u/gridmine/js/trees.js');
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


// ===== T06: конверсия =====
const C = GM.market;
GM.state = GM.freshState(); s = GM.state; s.gold = 1000;
GM.build(0, 1, 'smithy');
ok('smithyCount=1', C.smithyCount() === 1);
C.smithyTick(10);
ok('smithy no res -> progress 1, 0 tools', s.smithyProgress === 1 && s.tools === 0);
s.resources.iron = 10; s.resources.coal = 10;
C.smithyTick(0.1);
ok('smithy 1 tool', s.tools === 1 && s.resources.iron === 5 && s.resources.coal === 5);
GM.state = GM.freshState(); s = GM.state; s.gold = 10000;
GM.build(0, 1, 'smithy');
GM.build(0, 2, 'mine');
GM.build(0, 6, 'coal_mine');
ok('convRate=1.5', GM.convRate() === 1.5);
s.resources.iron = 30; s.resources.coal = 30;
C.smithyTick(10 / 1.5);
ok('smithy 1.5x made 1', s.tools === 1 && s.resources.iron === 25);
GM.state = GM.freshState(); s = GM.state; s.gold = 1000;
GM.build(0, 1, 'market');
ok('marketCount=1', C.marketCount() === 1);
s.resources.stone = 30;
const mc = C.marketConvert('stone_to_gold', 1);
ok('market 1: 30->20 stone, +5 gold', mc.ok && mc.done === 1 && s.resources.stone === 20 && s.resources.gold === 5);
const mc2 = C.marketConvert('stone_to_gold', 1000);
ok('market max: 20->0 stone, +10 gold', mc2.done === 2 && s.resources.stone === 0 && s.resources.gold === 15);
ok('market no res', !C.marketConvert('stone_to_gold', 1).ok);
GM.state = GM.freshState(); s = GM.state; s.resources.stone = 100;
ok('market no building: fail', !C.marketConvert('stone_to_gold', 1).ok);
s.gold = 10000; GM.build(0, 1, 'quarry');
ok('no tools bonus=1', C.toolBonus() === 1);
s.tools = 1; s.gold = 1000;
const bt = C.buyTool();
ok('buy tool L1 (500g)', bt.ok && s.toolsOwned === 1 && s.tools === 0 && s.gold === 500);
ok('tool L1 bonus=1.25', Math.abs(C.toolBonus() - 1.25) < 1e-9);
GM.automation.upgrade(); GM.automation.upgrade();
ok('rates x 1.25 (L2)', Math.abs(GM.rates().stone - 1.25) < 1e-9);
s.tools = 1; s.gold = 2000;
const bt2 = C.buyTool();
ok('buy tool L2 (2000g)', bt2.ok && s.toolsOwned === 2 && s.gold === 0);
ok('tool L2 bonus=1.75', Math.abs(C.toolBonus() - 1.75) < 1e-9);
const bt3 = C.buyTool();
ok('buy tool L3 (10000g) fail: no tools', !bt3.ok);
s.tools = 1; s.gold = 10000;
const bt4 = C.buyTool();
ok('buy tool L3 ok', bt4.ok && s.toolsOwned === 3);
ok('tool L3 bonus=2.75', Math.abs(C.toolBonus() - 2.75) < 1e-9);
ok('tool max', !C.buyTool().ok);


// ===== T07: клетки =====
const C7 = GM;
GM.state = GM.freshState(); s = GM.state;
ok('cellCount start=1', GM.cellCount() === 1);

// buyCell: 1st cell = 500
s.gold = 1000;
const b1 = C7.buyCell();
ok('buyCell 1 ok', b1.ok && GM.cellCount() === 2);
ok('buyCell 1 cost 500', s.gold === 500);
ok('cellMult after 1 = 1.10', Math.abs(GM.cellMult() - 1.10) < 1e-9);

// buyCell 2nd = 2000
s.gold = 2000;
const b2 = C7.buyCell();
ok('buyCell 2 ok', b2.ok && GM.cellCount() === 3);
ok('cellMult after 2 = 1.375', Math.abs(GM.cellMult() - 1.375) < 1e-9);
ok('scaleDebuff 3 cells = 1', GM.scaleDebuff() === 1);

// scaleDebuff 5+ = -5%
GM.state = GM.freshState(); s = GM.state; s.gold = 999999;
for (let i = 0; i < 4; i++) C7.buyCell();
ok('cellCount 5', GM.cellCount() === 5);
ok('scaleDebuff 5 = 0.95', GM.scaleDebuff() === 0.95);

// scaleDebuff 8+ = -15%
for (let i = 0; i < 3; i++) C7.buyCell();
ok('cellCount 8', GM.cellCount() === 8);
ok('scaleDebuff 8 = 0.85', GM.scaleDebuff() === 0.85);

// scaleDebuff 10 = -25%
for (let i = 0; i < 2; i++) C7.buyCell();
ok('cellCount 10', GM.cellCount() === 10);
ok('scaleDebuff 10 = 0.75', GM.scaleDebuff() === 0.75);
ok('no next cell', C7.nextCell() === null);
ok('buyCell max fail', !C7.buyCell().ok);

// rates: gold_mine in cell 1, 5 cells (mult 1.1*1.25*1.5*2=4.125, debuff 0.95)
GM.state = GM.freshState(); s = GM.state; s.gold = 1000;
GM.build(0, 1, 'gold_mine');
GM.automation.upgrade(); // L2, rateMult 1
s.gold = 500; C7.buyCell(); // cell 2, mult 1.1
ok('rates gold 0.5*1.1=0.55', Math.abs(GM.rates().gold - 0.55) < 1e-9);

// buyCell no gold
GM.state = GM.freshState(); s = GM.state; s.gold = 100;
ok('buyCell no gold', !C7.buyCell().ok);

// ensureCells on fresh state
GM.state = GM.freshState();
C7.ensureCells();
ok('ensureCells fresh 1', GM.cellCount() === 1);



// ===== T08: дерево Добыча =====
const T = GM.trees;
GM.state = GM.freshState(); s = GM.state; s.gold = 100000;
GM.build(0, 1, 'quarry'); GM.build(0, 2, 'mine'); GM.build(0, 4, 'coal_mine'); GM.build(0, 5, 'gold_mine');
GM.automation.upgrade(); // L2
ok('tree base rates: stone=1', Math.abs(GM.rates().stone - 1) < 1e-9);
ok('next m1', T.nextNode() && T.nextNode().id === 'm1');
ok('buy m2 before m1 fail', !T.buyNode('m2').ok);
const t1 = T.buyNode('m1');
ok('buy m1 ok (500)', t1.ok && s.gold === 99290);
ok('tree m1 owned', T.treeOwned('m1'));
ok('m1 stone 1.25', Math.abs(GM.rates().stone - 1.25) < 1e-9);
ok('m1 gold 0.625', Math.abs(GM.rates().gold - 0.625) < 1e-9);
ok('buy m1 again fail', !T.buyNode('m1').ok);
const t2 = T.buyNode('m2');
ok('buy m2 ok (2000)', t2.ok && T.treeOwned('m2'));
ok('m2 iron 1.25*1.5=1.875', Math.abs(GM.rates().iron - 1.875) < 1e-9);
ok('m2 stone unchanged 1.25', Math.abs(GM.rates().stone - 1.25) < 1e-9);
const t3 = T.buyNode('m3');
ok('buy m3 ok', t3.ok && T.treeOwned('m3'));
ok('m3 stone 1.25*2=2.5', Math.abs(GM.rates().stone - 2.5) < 1e-9);
ok('m3 iron 1.875*2=3.75', Math.abs(GM.rates().iron - 3.75) < 1e-9);
const t4 = T.buyNode('m4');
ok('buy m4 ok', t4.ok);
ok('m4 gold 1.25*1.5=1.875', Math.abs(GM.rates().gold - 1.875) < 1e-9);
const t5 = T.buyNode('m5');
ok('buy m5 ok', t5.ok);
ok('m5 stone 2.5*2=5', Math.abs(GM.rates().stone - 5) < 1e-9);
ok('next null after all', T.nextNode() === null);
// no gold
GM.state = GM.freshState(); s = GM.state; s.gold = 100;
ok('buy m1 no gold', !T.buyNode('m1').ok);
// save/load trees
s.trees = ['m1', 'm2'];
ok('treeMult m1+m2 iron 1.5*1.25=1.875', Math.abs(T.treeMult().iron - 1.875) < 1e-9);
