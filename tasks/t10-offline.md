# T10: Offline

## Цель
8ч offline earnings.

## Что
- При загрузке: `offline = min(8h, now - lastSave) × rate`
- Toast: "Пока вас не было: +X"

## Подшаги
1. `lastSave` в state
2. При load: `offline = min(8h, delta) × rate`
3. Toast
4. Тесты: sim

## Статус
- [ ] Не начато
