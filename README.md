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
- npm run test:smoke проверяет запуск Account с PostgreSQL.
- npm run test:e2e запускает сквозные тесты Account, Auth, Transaction, PostgreSQL, Redis и Kafka в отдельном окружении.
- В GitHub Actions есть проверки integration, cross-service-e2e и kubernetes.

## Демонстрация

См. [порядок проверок и скриншотов](SCREENSHOTS.md).

## Если что-то не запустилось

- Порт занят. Закрой старые окна с серверами через Ctrl+C. Посмотри docker ps и проверь порты 3000, 3001, 3002, 5433, 6381 и 19092. Останавливать чужие проекты и удалять данные не нужно.
- Контейнер перезапускается. Выполни docker compose --project-directory docker --profile full logs --tail 30 account auth transaction. Не публикуй строки с паролями.
- В Swagger не получается войти. На новой базе сначала создай пользователя через POST /user. Вход в GitHub не связан с учётной записью в учебном приложении.
- После изменения исходников заново собери образ и повтори запуск с --profile full. Проверить статусы можно через docker compose --project-directory docker --profile full ps.

## Локальная проверка Kubernetes

Необязательный вариант для отдельного тестового кластера. Нужны kind, kubectl, Docker Desktop и уже собранный образ. База кластера отдельная, данные из Compose туда не переносятся. Следующие команды рассчитаны на CMD. Имя контекста задано явно.

~~~cmd
kind create cluster --name oni
kind load docker-image oni-account:local --name oni
kubectl --context kind-oni create secret generic oni-env --from-env-file=docker/.env
kubectl --context kind-oni apply -f k8s/infra.yaml
kubectl --context kind-oni wait --for=condition=available deployment --all --timeout=240s
kubectl --context kind-oni apply -f k8s/account.yaml
kubectl --context kind-oni rollout status deployment/account --timeout=180s
kubectl --context kind-oni apply -f k8s/services.yaml
kubectl --context kind-oni wait --for=condition=available deployment --all --timeout=180s
kubectl --context kind-oni get pods,services
~~~

Для доступа к Swagger Account из этого кластера открой отдельное окно и выполни kubectl --context kind-oni port-forward service/account 3100:3000. Затем открой http://localhost:3100/api.

## E2E: запуск из CMD

Отдельное тестовое окружение использует порты 13000–13002 и 16381. Обычная база и сервисы не затрагиваются. Docker Desktop должен быть запущен.

~~~cmd
npm ci
node init.mjs --e2e
docker build -t oni-account:e2e .
docker compose -f docker/docker-compose.e2e.yaml --env-file docker/.env.e2e up -d --no-build --wait
npm run test:e2e
docker compose -f docker/docker-compose.e2e.yaml --env-file docker/.env.e2e down -v
~~~

Последняя команда удаляет только тестовые контейнеры и их тестовую базу. В GitHub Actions результат находится в задании cross-service-e2e, шаг Run cross-service E2E. В тесте проверяются CRUD, поиск, валидация, уникальность, вход, обновление JWT, профиль, Redis (ключ и TTL), Kafka, пополнение, перевод, повторная обработка, списание и защита от отрицательного баланса, история и удаление пользователя.

## Публикация Docker-образа

На ветке main после успешных integration, cross-service-e2e и kubernetes автоматически выполняется задача publish. Она собирает общий образ для Account, Auth и Transaction и отправляет его в GitHub Container Registry (ghcr.io/knife1insteadofi/account) с тегами latest и SHA коммита. Пароли в образ не включаются. Для GitHub Actions используется автоматический GITHUB_TOKEN.
