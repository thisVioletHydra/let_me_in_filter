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
