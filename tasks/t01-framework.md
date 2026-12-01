# T01: Каркас + State

## Цель
index.html + js/state.js + css/style.css. Hero zone + пустая клетка.

## Что
- index.html: hero (золото + rate) + container для клетки
- js/state.js: state = { gold: 0, resources: {stone, wood, iron, coal}, cells: [{slots: [null×10]}] }, save/load localStorage
- css/style.css: тёмная тема, неон, hero 48px, grid 5×2
- Клетка: 10 слотов (grid 5×2), Хаб в слоте 0

## Подшаги
1. index.html: структура (hero + cell + panels)
2. css: тёмная тема, неон, grid
3. js/state.js: state, save(), load()
4. js/main.js: init, render
5. Browser smoke

## Статус
- [ ] Не начато
