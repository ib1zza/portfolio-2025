# План: Расширение пасхалок до 8 штук и система подсказок в контенте

## 1. Цель и контекст

Текущее состояние проекта: реализовано **6 пасхалок**.
Целевое состояние:
1. Расширить количество пасхалок до **8 штук** (добавить 2 новые, стилистически выверенные в духе классической эпохи Mac OS 7 / 80-90s computing).
2. Органично внедрить в контент сайта (тексты «About», «Credits», ридми файлов, ридми рабочих дисков, подсказки «Balloon Help», подсказки в терминале, системные описания расширений) достаточное количество явных и тонких намеков на **все 8 пасхалок**, чтобы внимательный посетитель мог самостоятельно найти каждую из них.
3. Обновить счетчики, документацию, тесты и интерфейс «Easter Egg Log».

---

## 2. Спецификация 8 пасхалок

| № | ID | Название | Триггер | Эффект |
|---|---|---|---|---|
| 1 | `hypercard-stack` | **HyperCard Stack** | Набрать `HYPERCARD` на клавиатуре (вне полей ввода) | Открывается окно эмулятора стека HyperCard с 4 карточками |
| 2 | `time-machine-hd` | **Time Machine HD** | Зажать `Option (Alt)` + кликнуть по пустому рабочему столу 5 раз за 4 секунды | На рабочем столе монтируется ретро-диск «Time Machine HD» со скриншотом 1988 года и текстами из будущего |
| 3 | `special-menu` | **Special** | Зажать `Shift` при клике / открытии меню Apple () в топбаре | Стандартное меню заменяется на специальное меню с шуточными утилитами («Defragment Reality», «Reboot Universe» и др.) |
| 4 | `last-disk` | **LAST_DISK.img** | Открыть диск «Time Machine HD» → в меню окна выбрать Special → «Reveal Last Disk» | На диске «Time Machine HD» появляется секретный файл `LAST_DISK.img` с философским текстом |
| 5 | `trash-bomb` | **Trash Bomb** | Кликнуть по иконке Корзины (Trash) 5 раз за 4 секунды | Анимация падающей бомбы System 7 и полноэкранный экран системной ошибки «Sad Mac» с кодами сбоя |
| 6 | `terminal-matrix` | **Terminal Matrix** | В приложении Terminal ввести и запустить команду `matrix` | Полноэкранный ретро-эффект дождя символов Matrix Rain |
| 7 | `konami-code` *(Новая)* | **Konami Arcade Mode** | Ввести на клавиатуре `↑ ↑ ↓ ↓ ← → ← → B A` | Звуковой фанфар / чиптюн-сигнал + визуальный эффект кратковременного инвертирования/CRT-глича + системный алерт/ачивка с отсылкой к 30 жизням в Contra и ретро-аркадам |
| 8 | `pirate-mac` *(Новая)* | **Pirate Macintosh** | Зажать `Option (Alt)` и кликнуть по иконке «Happy Mac» в диалоге «About This Macintosh» ( → About) | Иконка Happy Mac трансформируется в знаменитый 1-битный пиратский флаг Сьюзен Кэр (1983 Mac Team Pirate Flag), проигрывается винтажный Startup Chime и появляется секретная цитата Стива Джобса: *«It's better to be a pirate than join the navy»* |

---

## 3. Карта тонких намеков в контенте сайта

Каждая пасхалка снабжена тонкими, органичными намёками в стиле исторического контекста Mac OS 7 / ретро-компьютинга (без прямых инструкций, спойлеров и перечисления кнопок):

### 1. `hypercard-stack` (Код `HYPERCARD`)
- **`About Me / Skills`**: Упоминание HyperCard Билла Аткинсона как фундаментального источника вдохновения интерфейсной культуры.

### 2. `time-machine-hd` (Option + 5 кликов по десктопу)
- **`Experience / Grokhotov HD / Readme`**: Мысль о том, что работа с архивами и старыми системами учит смотреть на чистый холст с альтернативной перспективы (*alternate perspective*), открывая скрытые слои истории.

### 3. `special-menu` (Shift + меню )
- **`README_FROM_2035.txt`**: Тонкая заметка о том, что даже в знакомых системных меню можно обнаружить сюрпризы, если взглянуть на них под смещенным углом (*shifted perspective*).

### 4. `last-disk` (Time Machine HD → Special → Reveal Last Disk)
- **`future_projects.txt` (внутри Time Machine HD)**: Поэтичная строчка в списке планов: *«Discover what remains hidden in the archive disks»*.

### 5. `trash-bomb` (5 кликов по Корзине)
- **`Credits & Licenses / Apple Inspiration`**: Упоминание экранов системных сбоев (*Sad Mac*) как неотъемлемой части ретро-эпохи.

### 6. `terminal-matrix` (Команда `matrix`)
- **`Apex HD / Readme`**: Признание в любви к классической эстетике командной строки и CLI-хакерству.

### 7. `konami-code` (↑ ↑ ↓ ↓ ← → ← → B A)
- **`Apex HD / Readme` & `Space Invaders`**: Отсылка к классическим ретро-аркадам и уважению к традициям олдскульного гейминга.

### 8. `pirate-mac` (Option-клик по Happy Mac в About This Macintosh)
- **`Credits & Licenses / Apple Inspiration`**: Исторический экскурс о флаге Сьюзен Кэр 1983 года и девизе Стива Джобса *«Why join the navy if you can be a pirate?»*, отражающем бунтарский дух команды Macintosh.

---

## 4. План технических изменений

### 4.1. Модели и типы данных
- **`src/features/easter-eggs/easterEggDefinitions.ts`**:
  - Обновить union `EasterEggId`:
    ```typescript
    export type EasterEggId =
      | "hypercard-stack"
      | "time-machine-hd"
      | "special-menu"
      | "last-disk"
      | "trash-bomb"
      | "terminal-matrix"
      | "konami-code"
      | "pirate-mac";
    ```
  - Обновить массив `EASTER_EGG_DEFINITIONS` (всего 8 записей).
  - Проверить `EASTER_EGG_COUNT` (автоматически станет 8).

### 4.2. Провайдер пасхалок (`EasterEggProvider.tsx`)
- Добавить слушатель клавиатурной последовательности **Konami Code** (`ArrowUp, ArrowUp, ArrowDown, ArrowDown, ArrowLeft, ArrowRight, ArrowLeft, ArrowRight, b, a` / `KeyB, KeyA`).
- При успешном вводе:
  - Вызов `markFound("konami-code")`.
  - Запуск тактильного отклика `haptics.easterEgg("bootSequence")` / звукового эффекта.
  - Показ кратковременного ретро-уведомления или CRT-вспышки (Retro Arcade Mode unlocked).
- Добавить обработчик клика по Happy Mac в диалоге «About This Macintosh»:
  - Функция `recordAboutHappyMacClick(event: { altKey: boolean })` в контексте `EasterEggContext`.
  - При `altKey === true`: вызов `markFound("pirate-mac")` и переключение состояния на пиратский флаг с проигрыванием стартап-аккорда.

### 4.3. UI Компоненты
- **`AboutThisMacintosh.tsx`**:
  - Подключить `useEasterEggContext` / `recordAboutHappyMacClick`.
  - Поддержка переключения иконки с `happy_mac.svg` на `pirate_mac.svg` (или `pirate_flag`) при активации пасхалки, показ всплывающего ретро-бейджа с цитатой.
- **`EasterEggLogDocument.tsx`**:
  - Отображение прогресса `Found X of 8`.
  - Карточки/строки для 8 пасхалок.
- **`SpaceInvaders.tsx` / `Terminal.tsx` / `ResEdit.tsx`**:
  - Добавление подсказок и намеков в интерфейс и текстовые выводы.

### 4.4. Текстовый контент и файлы файловой системы
- **`src/store/fileSystem/content.ts`**:
  - Обновить `aboutContent`, `creditsContent`, `readmeFrom2035Content`, `futureProjectsContent`, `formatWorkDiskReadme`, `formatExtension`.
- **`src/features/balloon-help/balloonCopy.ts`**:
  - Добавить контекстные подсказки для Desktop, Apple Menu, Trash, Happy Mac, Space Invaders.
- **`src/components/Terminal/terminalCommands.ts`**:
  - Обновить тексты `help`, `motd`, `man`.

---

## 5. План тестирования и верификации

1. **Unit-тесты**:
   - `easterEggDefinitions.test.ts`: проверка списка из 8 ID и константы `EASTER_EGG_COUNT === 8`.
   - `EasterEggProvider.test.tsx`: тестирование триггера Konami Code и триггера Pirate Mac.
   - `useEasterEggProgress.test.ts`: корректное сохранение и восстановление 8 пасхалок в `localStorage`.
   - `content.test.ts` / `initialItems.test.ts`: проверка целостности контента.
2. **Интеграционное тестирование**:
   - Запуск `npm run test` (Vitest) — 100% зеленые тесты.
   - Запуск `npm run typecheck` (tsc) — отсутствие ошибок типов.
   - Запуск `npm run lint` / `npm run build` — успешная сборка.
3. **Ручная верификация сценариев нахождения**:
   - Проверить срабатывание всех 8 триггеров.
   - Открыть `EasterEggLogDocument` и убедиться в заполнении шкалы `8 of 8`.
   - Проверить наличие и читаемость подсказок в документах и всплывающих окнах.
