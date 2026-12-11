# pipeline-progress

Мод для Claude Code (вкладка Code в Claude Desktop и терминал). Над строкой ввода он показывает полосу прогресса текущей задачи пайплайна: заполненность, процент, стадию, время окончания и отметку «● ждёт вас», когда пайплайн ждёт ответа от человека.

```
███████████░░░░░░░░░  57%  проверка трёх правок  → 21:20  ● ждёт вас
```

Данные берутся из карточки статуса, которую пайплайн пишет для каждой сессии. Это те же данные, что попадают на страницу «Ход работ». В сессиях без такой карточки полосы нет.

## Установка

Попросите своего агента Claude Code установить мод из этого репозитория или выполните команду сами.

**Для агента: выполни в shell**

```bash
claude plugin marketplace add innoxxicide/pipeline-progress
claude plugin install pipeline-progress@pipeline-progress
```

Если первая команда не смогла скачать репозиторий (например, нет SSH-ключа для GitHub), добавьте маркетплейс по HTTPS и повторите установку:

```bash
claude plugin marketplace add https://github.com/innoxxicide/pipeline-progress.git
claude plugin install pipeline-progress@pipeline-progress
```

Плагин ставится для пользователя, то есть во все сессии. В новых сессиях полоса появится сама. В уже открытых сессиях наберите `/reload-plugins` или перезапустите их.

Другие способы:
- в терминальной сессии Claude Code: `/plugin install pipeline-progress --marketplace innoxxicide/pipeline-progress`;
- в Claude Desktop: кнопка **+** рядом с полем ввода → **Plugins** → **Add marketplace** → `innoxxicide/pipeline-progress` → **Add plugin**.

### Требования

- Claude Code с поддержкой модов: проверено на 2.1.341, на старых версиях плагин установится, но полоса не появится;
- пайплайн, который пишет карточки статуса (см. ниже);
- политика организации должна разрешать ставить плагины из маркетплейсов на GitHub.

## Как это работает

Мод читает файл `<системная temp-папка>/claude_status/<id сессии>.md`:

- temp-папка ищется в том же порядке, что у Python `tempfile.gettempdir()`: `TMPDIR`, `TEMP`, `TMP`, затем `/tmp`. На Windows это обычно `%TEMP%`, на macOS — `$TMPDIR`;
- id сессии — тот же, что `$CLAUDE_CODE_SESSION_ID`.

Файл перечитывается каждые 3 секунды, если он изменился, и в конце каждого хода.

Из карточки берутся:

| Строка карточки | Что показывает полоса |
| --- | --- |
| `NN% ████░░░░ · <стадия> · ~<Δt> → HH:MM <TZ>` | заполненность цветом акцента Claude Desktop (как у кружка контекста), процент, стадию, `→ HH:MM` |
| `От вас  <текст>` | оранжевую полосу и метку «● ждёт вас» |
| `#done` первой строкой или 100% | задача закрыта, полоса скрыта |

Поддерживается и старый формат: `NN% · <стадия> · <название>`.

## Удаление

```bash
claude plugin uninstall pipeline-progress@pipeline-progress
claude plugin marketplace remove pipeline-progress
```

## Разработка

- `hooks/parse.ts` — разбор карточки;
- `hooks/register.tsx` — опрос файла и отрисовка;
- `hooks/parse.test.ts` — тесты разбора, запуск: `claude plugin test .`;
- проверка плагина: `claude plugin validate .`.
