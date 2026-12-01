# T09: Дерево — Промышленность

## Цель
Ветка "Промышленность": 5 узлов, конверсия + авто.

## Что
- Узел 1: Конверсия (Smithy ×2) — 500
- Узел 2: Оптовая торговля (Market ×2) — 2K
- Узел 3: Заводы (новое здание: Factory, 10/с) — 5K
- Узел 4: Энергетика (уголь → electricity, rate ×2) — 10K
- Узел 5: Авто-конверсия (Smithy/Market авто) — 25K
- UI: панель дерева

## Подшаги
1. TREE_INDUSTRY = [{id, name, cost, effect}]
2. buyNode(id)
3. Effects: Smithy/Market rate, Factory building, electricity
4. UI: панель
5. Тесты: sim

## Статус
- [ ] Не начато
