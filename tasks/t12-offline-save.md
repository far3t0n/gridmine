# T12: Offline + Save

## Цель
Offline 8ч. Save/load localStorage. Export/import.

## Что
- lastSave в state
- При load: offline = min(8h, now - lastSave) × rate
- Toast: "Пока вас не было: +X"
- Auto-save: 30с
- Export/Import: buttons (JSON)

## Подшаги
1. state.lastSave
2. load(): offline calc + toast
3. save(): localStorage, setInterval 30с
4. Export/Import: buttons
5. Тесты: sim

## Статус
- [ ] Не начато
