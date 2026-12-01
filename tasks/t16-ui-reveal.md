# T16: UI — progressive reveal + first action

## Цель
Игрок видит только то, что нужно. Не 8 панелей лбом.

## Что
- Стартовое состояние: видны только hero + клетка + ресурсы
- Панели появляются по мере прогресса:
  - 1 здание → конверсия
  - 100 золота → автоматизация
  - 1 дерево узел → деревья
  - 10K золота → клетки
  - 1M золота → prestige
- First action: "Построй здание" (highlight первого слота)
- Panels: collapse по умолчанию (кроме клетка + ресурсы)

## Подшаги
1. UI state: revealFlags (conversion, automation, trees, cells, prestige)
2. Render: показываем только revealed панели
3. First action: highlight + tooltip
4. Collapse: click header → toggle
5. Тесты: browser smoke

## Статус
- [ ] Не начато
