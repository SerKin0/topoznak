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

## Если workflow падает с ошибкой Pages Not Found

Ошибка `Get Pages site failed` означает, что в репозитории ещё не включён источник GitHub Actions.
Этот workflow сам включает источник через параметр `enablement: true`, но его нужно один раз запустить заново:

1. Откройте вкладку Actions.
2. Выберите Deploy to GitHub Pages.
3. Нажмите Run workflow, ветка `main`.

Если кнопки нет, включите источник вручную: Settings, Pages, Source: GitHub Actions, затем снова Run workflow.

Для включения через API нужен токен с правом `pages: write` или репозиторий должен разрешать
`GITHUB_TOKEN` управлять Pages в Settings, Actions, General, Workflow permissions: Read and write.
