# Loot Studio Desktop

Аудит 28cfd25. Vue 3, Vite 8, pnpm 12.29.0. Сохраняем App.vue, генератор фильтра,
режим pages и формат котировок src/market/snapshot.ts. studioLocal работает только
в dev. GitHub Actions static.yml публикует сайт. Базовые build, lint, check:types
и test:filter проходят. Knip 5 без конфигурации сообщает о 8 файлах, 2 экспортах
и 4 типах, включая запускаемые через tsx точки входа.

1. Обернуть dist в [Tauri 2](https://v2.tauri.app/start/frontend/vite/), проверить IPC и сборку.
2. Изолировать управление прозрачным окном, фокусом и горячей клавишей.
3. На Mac проверить [ScreenCaptureKit](https://developer.apple.com/documentation/screencapturekit/scscreenshotmanager)
   на окне CrossOver. Только разовый захват по нажатию согласно
   [GGG](https://www.pathofexile.com/developer/docs), без таймера чтения экрана.
   Скрывать по потере фокуса и таймауту. Риск блокировки сохраняется.
4. Публичный API не описывает строки Expedition. Проверить clipboard и Client.txt
   в игре. Для локального OCR сначала Vision, затем сравнить с Tesseract.
   Для рун нужны размеченные образцы, начать с нормализованной корреляции
   без OpenCV. Проверить котировки по лиге, суммы и пропуск неизвестных строк.
5. Проверить Windows Graphics Capture, DPI и MSI.
6. Проверить X11 и портал PipeWire на Wayland, упаковку и CI.

## Проверенный срез macOS 27.2 (Apple Silicon)

Из корня worktree выполните `pnpm install --frozen-lockfile`, затем `pnpm desktop`
для разработки или `pnpm desktop:build --debug --bundles app` для локального .app.
Нужны Xcode, Rust и macOS 14+. Для сайта остаются `pnpm studio` и `pnpm build`.
Глобальный shortcut выключен до явного включения. Откройте Expedition, проверьте
лигу, нажмите «Включить цены». В английском клиенте откройте Runeshape Combinations,
нажмите ⌥ Option + E (физическая клавиша У). При необходимости разрешите запись экрана для Loot Studio
и перезапустите приложение. Для проверки статуса снова откройте Expedition.

- Собран и запущен debug .app 49.24 MiB. В простое через 35 с процесс
  показывал 0.0% CPU и 101632 KiB RSS без дочерних WebKit. Нагрузка OCR не измерена.
- CoreGraphics видит окно CrossOver Path of Exile 2, 1728×1117 точек.
  Сам захват, разрешения приложения, фокус, Retina, несколько дисплеев,
  координаты подписей и работа shortcut требуют ручной проверки.
- Swift/AppKit управляет NSPanel и Vision. Rust получает текст и координаты,
  сопоставляет заголовок и строки вида «3x Regal Orb» с точными котировками.
  Захватывается целое окно. Уверенность Vision от 0.85. Скрытие через 8 секунд
  или при потере фокуса. Закрытие меню внутри игры автоматически не определяется.
- При включении и каждые 30 минут загружается общий [market.json](https://thisviolethydra.github.io/let_me_in_filter/market.json).
  При сбое сохраняется последний успешный прайс в памяти, повтор через 5 минут.
  Горячая клавиша читает только кеш выбранной лиги. Возраст считается по fetchedAt,
  поскольку публикация GitHub Pages может задерживаться. Проверка опубликованных цен
  и пяти Warding Rune со скриншота выполняется командой
  `cargo test --manifest-path src-tauri/Cargo.toml -- --include-ignored`.
- Прошли 44 теста фильтра, typecheck, lint с предупреждениями, обычная и pages
  сборки, fmt и clippy. Knip сохраняет исходные замечания.
- Остались образцы рун, привязка OCR к строкам и безопасным зонам, ROI, расширенная
  диагностика, реестр модулей и перенос платформенных функций. Матрица CI
  запускается вручную или на PR. Windows и Linux пока только оболочка без захвата.
