# T11: Prestige

## Цель
1M золото → кристаллы. +10% rate каждый. Reset.

## Что
- crystals = floor(sqrt(totalGold / 1e6))
- Rate: × (1 + 0.1 × crystals)
- Reset: gold, resources, buildings, cells
- Остаётся: crystals, trees
- UI: панель prestige, кнопка reset, confirm

## Подшаги
1. calculateCrystals()
2. prestige() — reset state
3. Rate: × crystal bonus
4. UI: панель, кнопка, confirm
5. Тесты: sim

## Статус
- [x] Готово (2026-12-01)
