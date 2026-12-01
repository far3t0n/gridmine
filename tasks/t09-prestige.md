# T09: Престиж

## Цель
Reset: data→0, кристаллы = floor(sqrt(total/1e6)).

## Что
- 1M data → 1 кристалл
- Кристаллы: +10% rate каждый
- UI: панель престиж, кнопка reset

## Подшаги
1. `crystals() = floor(sqrt(total/1e6))`
2. Rate: `× (1 + 0.1 × crystals)`
3. Reset: data=0, nodes=[], captured=[]
4. UI: панель, кнопка
5. Тесты: sim

## Статус
- [ ] Не начато
