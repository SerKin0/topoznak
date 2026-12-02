# GitHub Pages

Сайт публикуется автоматически при каждом push в ветку `main`.
Сборка берёт только файлы приложения:

- `index.html`
- `app.js`, `data.js`, `grading.js`, `photos.js`
- `styles.css`, `app-static.css`
- `favicon.svg`
- `assets/symbols/*.png` и `assets/shapes/*.png`

Служебные папки `screenshots`, `tools`, `data`, архив и `bat`-файлы на сайт не попадают.

Все пути в приложении относительные, навигация идёт через хэш, поэтому публикация в подпапке репозитория не ломает ссылки.

Точка входа: `index.html`. Разделы открываются по хэшу:

- `/#trainer` тренировка
- `/#atlas` атлас
- `/#photos` фото
- `/#progress` прогресс
