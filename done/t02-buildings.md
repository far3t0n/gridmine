# T02: Здания (7 шт)

## Цель
Строим здания в слоты. Каждое даёт ресурс.

## Что
- 7 зданий: Quarry (камень), Lumber Mill (дерево), Mine (железо), Coal Mine (уголь), Gold Mine (золото), Smithy (конверсия), Market (конверсия)
- Клик на слот → меню зданий → строим (цена в золоте)
- Rate: 1/с (gold 0.5/с)
- UI: иконка здания в слоте, rate в hero

## Подшаги
1. js/buildings.js: BUILDINGS = [{id, name, icon, resource, rate, cost}]
2. Клик на слот: меню (7 зданий), build(id)
3. Rate: sum(buildings.rate)
4. UI: иконки, rate
5. Тесты: sim + browser

## Статус
- [x] Готово 2026-12-01
