# T15: Design — wide layout + collapse

## Цель
Широкий экран: 2 колонки. Клетка = центр. Collapse panels.

## Что
- Desktop (>768px): 2 колонки
  - Left: клетка (10 слотов) + hero (золото, rate)
  - Right: панели (ресурсы, здания, конверсия, деревья, автоматизация, prestige)
- Mobile: 1 колонка, collapse
- Клетка = hero zone (самое видимое)
- Panels: collapse/expand (как в Data Mine)
- Деревья: progressive reveal (узлы появляются по мере прогресса)

## Подшаги
1. CSS: media query 768px, 2 колонки
2. Left: hero + клетка (grid 5×2)
3. Right: panels (collapse)
4. Деревья: hidden until first node bought
5. Тесты: browser 375px + 1280px

## Статус
- [ ] Не начато
