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
require('/home/u/gridmine/js/prestige.js');
require('/home/u/gridmine/js/offline.js');
require('/home/u/gridmine/js/sound.js');
const GM = window.GM;
const A = GM.automation;
let s = GM.state;
const ok = (name, cond) => console.log((cond ? 'PASS' : 'FAIL') + ' ' + name);

// t14: старт включает Quarry в слот 1 — старые тесты строят в слот 1 сами, чиним слот
function clearSlot1(){ GM.demolish(0,1); }



// 1) L1: rate 0, клик +1
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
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
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 50;
ok('upgrade no gold', !A.upgrade().ok && A.level() === 1);

// 6) Соседство × автоматизация: quarry+lumber, L3
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'quarry');
GM.build(0, 2, 'lumber_mill');
A.upgrade(); A.upgrade(); // L3
const rr = GM.rates();
ok('pair+L3 stone=1.2*5=6', Math.abs(rr.stone - 6) < 1e-9);
ok('pair+L3 wood=6', Math.abs(rr.wood - 6) < 1e-9);

// 7) gold_mine × automation
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'gold_mine');
A.upgrade();
ok('L2 gold_mine 0.5', GM.rates().gold === 0.5);
ok('GM.goldRate legacy', GM.goldRate() === 0.5);

// 8) Клик по конверсии (smithy) = null
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'smithy');
ok('click smithy null', A.clickBuilding(0, 1) === null);


// ===== T06: конверсия =====
const C = GM.market;
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'smithy');
ok('smithyCount=1', C.smithyCount() === 1);
C.smithyTick(10);
ok('smithy no res -> progress 1, 0 tools', s.smithyProgress === 1 && s.tools === 0);
s.resources.iron = 10; s.resources.coal = 10;
C.smithyTick(0.1);
ok('smithy 1 tool', s.tools === 1 && s.resources.iron === 5 && s.resources.coal === 5);
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 10000;
GM.build(0, 1, 'smithy');
GM.build(0, 2, 'mine');
GM.build(0, 6, 'coal_mine');
ok('convRate=1.5', GM.convRate() === 1.5);
s.resources.iron = 30; s.resources.coal = 30;
C.smithyTick(10 / 1.5);
ok('smithy 1.5x made 1', s.tools === 1 && s.resources.iron === 25);
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'market');
ok('marketCount=1', C.marketCount() === 1);
s.resources.stone = 30;
const mc = C.marketConvert('stone_to_gold', 1);
ok('market 1: 30->20 stone, +5 gold', mc.ok && mc.done === 1 && s.resources.stone === 20 && s.resources.gold === 5);
const mc2 = C.marketConvert('stone_to_gold', 1000);
ok('market max: 20->0 stone, +10 gold', mc2.done === 2 && s.resources.stone === 0 && s.resources.gold === 15);
ok('market no res', !C.marketConvert('stone_to_gold', 1).ok);
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.resources.stone = 100;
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
GM.state = GM.freshState(); s = GM.state; clearSlot1();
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
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 999999;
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
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'gold_mine');
GM.automation.upgrade(); // L2, rateMult 1
s.gold = 500; C7.buyCell(); // cell 2, mult 1.1
ok('rates gold 0.5*1.1=0.55', Math.abs(GM.rates().gold - 0.55) < 1e-9);

// buyCell no gold
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100;
ok('buyCell no gold', !C7.buyCell().ok);

// ensureCells on fresh state
GM.state = GM.freshState();
C7.ensureCells();
ok('ensureCells fresh 1', GM.cellCount() === 1);



// ===== T08: дерево Добыча =====
const T = GM.trees;
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100000;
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
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100;
ok('buy m1 no gold', !T.buyNode('m1').ok);
// save/load trees
s.trees = ['m1', 'm2'];
ok('treeMult m1+m2 iron 1.5*1.25=1.875', Math.abs(T.treeMult().iron - 1.875) < 1e-9);


// ===== T09: дерево Промышленность =====
const T9 = GM.trees;
// i1: Smithy ×2
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 10000;
GM.build(0, 1, 'smithy');
s.resources.iron = 100; s.resources.coal = 100;
const before1 = s.tools;
C.smithyTick(10);
const base1 = s.tools - before1;
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 10000;
GM.build(0, 1, 'smithy');
T9.buyNode('i1');
s.resources.iron = 100; s.resources.coal = 100;
C.smithyTick(10);
ok('i1 Smithy x2 (2 tools)', s.tools === base1 * 2);

// i2: Market x2 (10 stone -> 10 gold per press)
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 10000;
GM.build(0, 1, 'market');
T9.buyNode('i1'); T9.buyNode('i2');
s.resources.stone = 100;
const mc9 = C.marketConvert('stone_to_gold', 1);
ok('i2 Market x2 (1 press = 20 stone -> 10 gold)', mc9.ok && mc9.done === 1 && s.resources.stone === 80 && s.resources.gold === 10);
ok('i2 batch 3 (60 stone -> 30 gold)', C.marketConvert('stone_to_gold', 3).done === 3 && s.resources.stone === 20 && s.resources.gold === 40);

// i3: Factory building +1/s all
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100000;
GM.build(0, 1, 'quarry');
ok('factory locked before i3', !GM.build(0, 2, 'factory').ok);
GM.automation.upgrade(); // L2
T9.buyNode('i1'); T9.buyNode('i2'); T9.buyNode('i3');
ok('factory unlocked after i3', GM.build(0, 2, 'factory').ok);
ok('factoryCount=1', GM.factoryCount() === 1);
const r9 = GM.rates();
ok('factory +1/s stone', Math.abs(r9.stone - 2) < 1e-9); // quarry 1*1 + factory 1
ok('factory +1/s gold (no gold mine)', Math.abs(r9.gold - 1) < 1e-9);

// i4: energy x2
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100000;
GM.build(0, 1, 'quarry');
GM.automation.upgrade(); // L2
T9.buyNode('i1'); T9.buyNode('i2'); T9.buyNode('i3'); T9.buyNode('i4');
GM.build(0, 2, 'factory');
const r10 = GM.rates();
ok('i4 x2 all (quarry 1*2 + factory 1*2 = 4)', Math.abs(r10.stone - 4) < 1e-9);

// i5: auto-convert (i2 x2: 2 trades per 2s)
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100000;
GM.build(0, 1, 'market');
T9.buyNode('i1'); T9.buyNode('i2'); T9.buyNode('i3'); T9.buyNode('i4'); T9.buyNode('i5');
s.resources.stone = 100;
s.marketAutoProgress = 0;
const trades = C.marketAutoTick(2);
ok('i5 auto trade 2 in 2s (i2 x2)', trades === 2 && s.resources.stone === 80 && s.resources.gold === 10);
const trades2 = C.marketAutoTick(2);
ok('i5 auto trade again x2', trades2 === 2 && s.resources.gold === 20);

// sequence: industry nodes in order
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100;
ok('i2 before i1 fail', !T9.buyNode('i2').ok);
ok('i5 before others fail', !T9.buyNode('i5').ok);
ok('nextNode industry = i1', T9.nextNode('industry') && T9.nextNode('industry').id === 'i1');
// mining sequence still works
ok('nextNode mining = m1', T9.nextNode() && T9.nextNode().id === 'm1');

// ===== t10: Инфраструктура =====
console.log('--- t10: infra tree ---');
const T10 = GM.trees;

// sequence: f2 before f1 fails
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100000;
ok('f2 before f1 fail', !T10.buyNode('f2').ok);
ok('f5 before others fail', !T10.buyNode('f5').ok);
ok('nextNode infra = f1', T10.nextNode('infra') && T10.nextNode('infra').id === 'f1');
ok('nextNode mining still = m1', T10.nextNode() && T10.nextNode().id === 'm1');

// f1: adjacency +50% (pair 1.2 → 1.3)
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'quarry');
GM.build(0, 2, 'lumber_mill');
GM.automation.upgrade(); // L2
let r = GM.rates();
ok('f0: pair 1.2 stone', Math.abs(r.stone - 1.2) < 1e-9);
T10.buyNode('f1');
r = GM.rates();
ok('f1: pair 1.8 stone', Math.abs(r.stone - 1.8) < 1e-9);
ok('f1: pair 1.8 wood', Math.abs(r.wood - 1.8) < 1e-9);

// f1: smithy triple 1.5 → 2.25
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 2, 'smithy');
GM.build(0, 1, 'mine');
GM.build(0, 3, 'coal_mine');
ok('smithy convRate 1.5', Math.abs(GM.convRate() - 1.5) < 1e-9);
T10.buyNode('f1');
ok('f1: smithy convRate 2.25', Math.abs(GM.convRate() - 2.25) < 1e-9);

// f4: scaleDebuff -50%
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 300000;
s.captured = 10;
ok('debuff 10 = 0.75', GM.scaleDebuff() === 0.75);
T10.buyNode('f1'); T10.buyNode('f2'); T10.buyNode('f3'); T10.buyNode('f4');
ok('f4: debuff 10 = 0.875', Math.abs(GM.scaleDebuff() - 0.875) < 1e-9);
ok('f4: debuff 3 = 1', GM.scaleDebuff.call ? (s.captured = 3, GM.scaleDebuff() === 1) : false);

// f5: cell cost -50%
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100000;
ok('cellCost base 500', GM.cellCost() === 500);
T10.buyNode('f1'); T10.buyNode('f2'); T10.buyNode('f3'); T10.buyNode('f4'); T10.buyNode('f5');
ok('f5: cellCost 250', GM.cellCost() === 250);
const bc = GM.buyCell();
ok('f5: buy cell for 250', bc.ok && Math.abs(s.gold - (100000 - 42500 - 250)) < 1e-9 && GM.cellCount() === 2);

// f2: offlineCap
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100000;
ok('offlineCap base 8h', GM.trees.offlineCap() === 28800);
T10.buyNode('f1'); T10.buyNode('f2');
ok('f2: offlineCap 12h', GM.trees.offlineCap() === 43200);

// f3: rateCap helper
ok('rateCap base 100', GM.trees.rateCap().cap === 100);
T10.buyNode('f3');
ok('f3: rateCap 150', GM.trees.rateCap().cap === 150);

// infra full: 5 nodes, gold spent = 500+2000+5000+10000+25000
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100000;
T10.buyNode('f1'); T10.buyNode('f2'); T10.buyNode('f3'); T10.buyNode('f4'); T10.buyNode('f5');
ok('infra 5 nodes owned', GM.state.trees.length === 5);
ok('infra gold spent 42500', Math.abs(s.gold - (100000 - 42500)) < 1e-9);
ok('nextNode infra = null after all', T10.nextNode('infra') === null);

// ===== T11: prestige =====
console.log('--- t11: prestige ---');
const P = GM.prestige;
// fresh: 0 кристаллов
GM.state = GM.freshState(); s = GM.state; clearSlot1();
ok('t11: start crystals=0', (s.crystals || 0) === 0);
ok('t11: crystalMult=1', Math.abs(P.crystalMult() - 1) < 1e-9);
ok('t11: 0 gold -> 0 crystals', P.calculateCrystals() === 0);
ok('t11: prestige <1M fail', !P.prestige().ok);

// totalGold 1M -> 1 кристалл
s.totalGold = 1e6;
ok('t11: 1M -> 1 crystal', P.calculateCrystals() === 1);
s.totalGold = 4e6;
ok('t11: 4M -> 2 crystals', P.calculateCrystals() === 2);
s.totalGold = 2.5e6;
ok('t11: 2.5M -> 1 crystal (floor sqrt)', P.calculateCrystals() === 1);

// addEarned
GM.state = GM.freshState(); s = GM.state; clearSlot1();
P.addEarned(100.5); P.addEarned(99.5);
ok('t11: addEarned sums', Math.abs(s.totalGold - 200) < 1e-9);
P.addEarned(0); P.addEarned(-5);
ok('t11: addEarned ignores 0/neg', Math.abs(s.totalGold - 200) < 1e-9);

// rate × crystalMult
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'quarry');
GM.automation.upgrade(); // L2
ok('t11: base stone=1', Math.abs(GM.rates().stone - 1) < 1e-9);
s.crystals = 1;
ok('t11: 1 crystal stone=1.1', Math.abs(GM.rates().stone - 1.1) < 1e-9);
s.crystals = 10;
ok('t11: 10 crystals stone=2', Math.abs(GM.rates().stone - 2) < 1e-9);

// factory тоже × pm
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 100000;
GM.automation.upgrade();
GM.trees.buyNode('i1'); GM.trees.buyNode('i2'); GM.trees.buyNode('i3');
GM.build(0, 1, 'factory');
const fBase = GM.rates().stone;
s.crystals = 5;
ok('t11: factory x pm', Math.abs(GM.rates().stone - fBase * 1.5) < 1e-9);

// prestige: reset + кристаллы
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 5000;
s.resources.stone = 999; s.resources.iron = 50;
s.cells = [{ slots: new Array(10).fill(null) }, { slots: new Array(10).fill(null) }];
s.captured = 3; s.automation = 4; s.tools = 3; s.toolsOwned = 2;
s.smithyProgress = 0.5; s.marketAutoProgress = 0.7;
s.trees = ['m1'];
s.totalGold = 4e6;
const pr = P.prestige();
ok('t11: prestige ok +2', pr.ok && pr.gain === 2 && pr.total === 2);
ok('t11: crystals=2', s.crystals === 2);
ok('t11: gold reset', s.gold === 0);
ok('t11: resources reset', s.resources.stone === 0 && s.resources.iron === 0);
ok('t11: cells reset', s.cells.length === 1 && s.captured === 1);
ok('t11: automation reset L1', s.automation === 1);
ok('t11: tools reset', s.tools === 0 && s.toolsOwned === 0);
ok('t11: progress reset', s.smithyProgress === 0 && s.marketAutoProgress === 0);
ok('t11: trees survive', s.trees.length === 1 && s.trees[0] === 'm1');
ok('t11: totalGold survives', Math.abs(s.totalGold - 4e6) < 1e-9);
ok('t11: rate x1.2 after', Math.abs(P.crystalMult() - 1.2) < 1e-9);

// second prestige: +1 (sqrt(4M)=2, total 3)
s.totalGold = 9e6;
const pr2 = P.prestige();
ok('t11: second prestige +3', pr2.ok && pr2.gain === 3 && pr2.total === 5);
ok('t11: crystals=5', s.crystals === 5);

// save/load roundtrip (node без localStorage — эмулируем сериализацией)
GM.state = GM.freshState(); s = GM.state; clearSlot1();
s.crystals = 7; s.totalGold = 49e6; s.trees = ['m1','i2'];
const serialized = JSON.stringify(GM.state);
GM.state = GM.freshState();
Object.assign(GM.state, JSON.parse(serialized));
ok('t11: save/load crystals', GM.state.crystals === 7);
ok('t11: save/load totalGold', Math.abs(GM.state.totalGold - 49e6) < 1e-9);
ok('t11: save/load trees', GM.state.trees.length === 2);


// ===== T12: offline + save =====
console.log('--- t12: offline + save ---');
const O = GM.offline;

// cap: base 8h (task), f2 tree = 8h (already 28800)
GM.state = GM.freshState(); s = GM.state; clearSlot1();
ok('t12: cap base 28800 (8h)', O.cap() === 28800);
ok('t12: MAX_OFFLINE 8h', O.MAX_OFFLINE === 28800);

// computeGains: quarry L2 1/s stone
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'quarry');
GM.automation.upgrade(); // L2
s.resources.stone = 0;
const gains = O.computeGains(10);
ok('t12: gains stone 10', Math.abs(gains.stone - 10) < 1e-9);
ok('t12: state stone 10', Math.abs(s.resources.stone - 10) < 1e-9);

// applyOffline: lastTick 2h ago -> 2h offline
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'quarry');
GM.automation.upgrade();
s.lastTick = Date.now() - 2 * 3600 * 1000;
s.resources.stone = 0;
const off = O.applyOffline();
ok('t12: offline 2h detected', off && off.seconds === 7200);
ok('t12: offline total 7200 stone', Math.abs(off.total - 7200) < 1e-9);
ok('t12: state stone 7200', Math.abs(s.resources.stone - 7200) < 1e-9);

// cap: 10h ago -> capped at 8h
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'quarry');
GM.automation.upgrade();
s.lastTick = Date.now() - 10 * 3600 * 1000;
s.resources.stone = 0;
const off2 = O.applyOffline();
ok('t12: capped 8h', off2 && off2.seconds === 28800);
ok('t12: capped total 28800', Math.abs(off2.total - 28800) < 1e-9);

// gold: gold_mine 0.5/s L2, 1h -> 1800 gold
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000;
GM.build(0, 1, 'gold_mine');
GM.automation.upgrade(); // L2
s.gold = 0;
s.lastTick = Date.now() - 3600 * 1000;
s.totalGold = 0;
const off3 = O.applyOffline();
ok('t12: offline gold 1800', off3 && Math.abs(off3.total - 1800) < 1e-9);
ok('t12: state gold 1800', Math.abs(s.gold - 1800) < 1e-9);
ok('t12: totalGold 1800', Math.abs(s.totalGold - 1800) < 1e-9);

// no offline: fresh lastTick = now
GM.state = GM.freshState(); s = GM.state; clearSlot1();
ok('t12: no offline fresh', O.applyOffline() === null);

// export/import roundtrip
GM.state = GM.freshState(); s = GM.state; clearSlot1(); s.gold = 1000; s.crystals = 3; s.trees = ['m1'];
GM.build(0, 1, 'quarry'); // -10
s.gold = 1234;
const exp = O.exportSave();
ok('t12: export json', exp.includes('1234') && exp.includes('"m1"'));
const parsed = JSON.parse(exp);
ok('t12: export v=1', parsed.v === 1 && parsed.state.gold === 1234);
// import into fresh
GM.state = GM.freshState();
ok('t12: import ok', O.importSave(exp));
ok('t12: import gold', GM.state.gold === 1234);
ok('t12: import crystals', GM.state.crystals === 3);
ok('t12: import trees', GM.state.trees.length === 1 && GM.state.trees[0] === 'm1');
ok('t12: import quarry', GM.state.cells[0].slots[1] !== null);
// import bad
ok('t12: import bad json', !O.importSave('not json'));
ok('t12: import bad obj', !O.importSave('{"foo":1}'));

// ===== t13: sound =====
ok('t13: sound object', GM.sound && typeof GM.sound.build === 'function');
ok('t13: sound methods', typeof GM.sound.convert === 'function' && typeof GM.sound.prestige === 'function' && typeof GM.sound.click === 'function');
ok('t13: sound enabled default', GM.sound.isEnabled() === true);
ok('t13: sound toggle', GM.sound.toggle() === false && GM.sound.isEnabled() === false);
ok('t13: sound toggle back', GM.sound.toggle() === true && GM.sound.isEnabled() === true);
// blip calls should not throw (no AudioContext in node → ensure() returns false, no-op)
ok('t13: blip no-throw (no ctx)', (function(){ try { GM.sound.build(); GM.sound.convert(); GM.sound.prestige(); GM.sound.click(); return true; } catch(e) { return false; } })());

// ===== t16: progressive reveal =====
require('/home/u/gridmine/js/reveal.js');
const RV = GM.reveal;
ok('t16: reveal object', RV && typeof RV.apply === 'function' && typeof RV.firstAction === 'function');
ok('t16: 5 panels', RV.PANELS.length === 5);
ok('t16: buildingCount start', (function(){ GM.state = GM.freshState(); return RV.buildingCount() === 1; })());
// fresh state: conv test true (quarry), auto false (gold=10<100), cells false, trees false, prestige false
const convT = RV.PANELS.find((p) => p.id === 'conv').test();
const autoT = RV.PANELS.find((p) => p.id === 'auto').test();
const cellsT = RV.PANELS.find((p) => p.id === 'cells').test();
const treesT = RV.PANELS.find((p) => p.id === 'trees').test();
const presT = RV.PANELS.find((p) => p.id === 'prestige').test();
ok('t16: fresh conv=true', convT === true);
ok('t16: fresh auto=false', autoT === false);
ok('t16: fresh cells=false', cellsT === false);
ok('t16: fresh trees=false', treesT === false);
ok('t16: fresh prestige=false', presT === false);
// gold 100 → auto
GM.state.gold = 100;
ok('t16: gold100 auto=true', RV.PANELS.find((p) => p.id === 'auto').test() === true);
// gold 10K → cells
GM.state.gold = 10000;
ok('t16: gold10K cells=true', RV.PANELS.find((p) => p.id === 'cells').test() === true);
// tree → trees
GM.state.trees = ['m1'];
ok('t16: tree trees=true', RV.PANELS.find((p) => p.id === 'trees').test() === true);
// 1M → prestige
GM.state.totalGold = 1000000;
ok('t16: 1M prestige=true', RV.PANELS.find((p) => p.id === 'prestige').test() === true);
// captured=2 → cells even without 10K
GM.state = GM.freshState(); GM.state.captured = 2; GM.state.cells.push({ slots: new Array(10).fill(null) });
ok('t16: captured2 cells=true', RV.PANELS.find((p) => p.id === 'cells').test() === true);
// buildingCount after build
GM.state = GM.freshState(); GM.state.gold = 1000; GM.build(0, 2, 'lumber_mill');
ok('t16: buildingCount=2', RV.buildingCount() === 2);
// apply() no-throw in node (no document)
ok('t16: apply no-throw (no dom)', (function(){ try { RV.apply(); return true; } catch(e) { return false; } })());
// firstAction no-throw in node
ok('t16: firstAction no-throw (no dom)', (function(){ try { RV.firstAction(); return true; } catch(e) { return false; } })());
