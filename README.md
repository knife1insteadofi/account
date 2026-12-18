# ОНИ. Account, Auth и Transaction

Практические работы по пособию Ю. Ю. Поповой «Node.js: разработка приложений в микросервисной архитектуре с нуля».

| Этап | Что проверить |
| --- | --- |
| lab1 | CRUD, проверка данных, вход и обновление JWT |
| lab2 | Redis и поиск пользователей с разбивкой по страницам |
| lab3 | Миграции PostgreSQL, баланс и переводы через HTTP |
| lab4 | Обмен событиями через Kafka |
| lab5 | Тесты, сборка, Docker Compose, Kubernetes и GitHub Actions |

## Запуск в Windows

Установить Docker Desktop с Linux-контейнерами и Node.js 24.15 или новее в линейке 24. Открыть CMD в корне проекта. Если сервисы уже запущены через npm или Yarn, остановить их в соответствующих окнах через Ctrl+C.

~~~cmd
node init.mjs
docker build -t oni-account:local .
docker compose --project-directory docker --profile full up -d --wait
docker compose --project-directory docker --profile full ps
~~~

Первая команда создаёт docker/.env только при отсутствии файла. Для старой копии с уже созданной БД сохранить DB_PASSWORD и добавить REDIS_PASSWORD, если его нет. В текущей рабочей копии настройки уже заполнены. Не удалять том PostgreSQL.

| Swagger | Назначение |
| --- | --- |
| [Account](http://localhost:3000/api) | Пользователи, баланс, проверка пароля |
| [Auth](http://localhost:3001/api) | Вход, обновление токенов, получение профиля |
| [Transaction](http://localhost:3002/api) | Пополнение, списание, перевод и история |

Остановка с сохранением данных PostgreSQL

~~~cmd
docker compose --project-directory docker --profile full stop
~~~

## Как устроен перевод

Transaction сохраняет операцию со статусом INPROGRESS и отправляет её UUID в тему transaction.saved. Account блокирует запись операции и обе строки пользователей в порядке UUID. Если средств недостаточно, баланс не меняется. Результат записывается в balance_receipts в той же транзакции PostgreSQL. При повторном событии Account использует готовый результат. Через balance.changed он передаёт статус сервису Transaction. Конечный статус можно проверить через GET /transaction/{id}.

Для учебного проекта оба сервиса используют одну базу. Перевод хранится одной записью с отправителем и получателем и виден обоим в истории. Суммы задаются в целых рублях. Только /auth/me требует JWT. Остальные учебные методы рассчитаны на локальную сеть Docker и демонстрацию с тестовыми данными. Не публиковать порты в интернете.

## Запуск без контейнеров приложений

Для демонстрации главы 4 остановить полный набор сервисов, затем выполнить в корне проекта

~~~cmd
npm ci
npm run build
docker compose --project-directory docker up -d --wait postgres redis
~~~

Открыть три окна CMD в корне проекта. Сначала запустить node dist/main.js и дождаться старта Account. В остальных окнах запустить node dist/auth.js и node dist/transaction.js. Без KAFKA_BROKER операции идут через HTTP. Для главы 5 удобнее запустить полный набор через Compose. В обоих режимах изменения схемы применяются автоматически при запуске Account.

## Проверки

- npm test запускает модульные тесты.
- npm run test:e2e требует PostgreSQL и проверяет запуск приложения.
- node test/scenario.mjs проверяет уже работающие сервисы. Создаёт две новые учебные записи и операции, поэтому запускать только на тестовой базе.
- В GitHub Actions проверка integration использует отдельные контейнеры, а kubernetes разворачивает временный кластер kind на ветке main. Команды находятся в .github/workflows/transaction-ci.yml.

## Демонстрация

См. [порядок проверок и скриншотов](SCREENSHOTS.md).
