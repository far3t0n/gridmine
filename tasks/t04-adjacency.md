# T04: Соседство

## Цель
Здания рядом = бонус.

## Что
- Quarry + Lumber Mill (рядом) = +20% камень
- Mine + Coal Mine (рядом) = +20% железо
- Smithy + Mine + Coal Mine (рядом) = +50% конверсия
- "Рядом" = 4 соседа (up/down/left/right) в той же клетке

## Подшаги
1. getNeighbors(slotIndex) — 4 соседа
2. adjacencyBonus(building) — проверяем соседей
3. Rate: × bonus
4. UI: highlight пар (glow)
5. Тесты: sim

## Статус
- [ ] Не начато
