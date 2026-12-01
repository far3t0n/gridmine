# T06: Логистика

## Цель
Rate cap: N узлов × M клеток = max rate.

## Что
- Cap = 50/с base
- Каждый "hub" (клетка типа ядро) = +25/с cap
- Rate = min(rawRate, cap)

## Подшаги
1. `logisticsCap()` = 50 + 25 × cores
2. Rate: `min(rawRate, cap)`
3. UI: indicator "логистика: 75/100"
4. Тесты: sim

## Статус
- [ ] Не начато
