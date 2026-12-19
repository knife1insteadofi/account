# ОНИ. Account, Auth и Transaction

Учебный проект на Node.js и NestJS с использованием PostgreSQL, Redis и Kafka.

## Сервисы

| Сервис | Назначение | Swagger |
| --- | --- | --- |
| Account | Создание, поиск, изменение и удаление пользователей | [localhost:3000/api](http://localhost:3000/api) |
| Auth | Авторизация, получение профиля, обновление JWT | [localhost:3001/api](http://localhost:3001/api) |
| Transaction | Пополнение, списание, перевод и история операций | [localhost:3002/api](http://localhost:3002/api) |

## Запуск

Необходимы Node.js 24 и Docker с Docker Compose.

```sh
node init.mjs
docker build -t oni-account:local .
docker compose --project-directory docker --profile full up -d --wait
```

Команда init.mjs создаёт локальный файл конфигурации docker/.env, если он ещё не существует.

Остановка сервисов с сохранением данных:

```sh
docker compose --project-directory docker --profile full stop
```

## E2E-тестирование

Тесты выполняются в отдельном окружении Docker Compose.

```sh
npm ci
node init.mjs --e2e
docker build -t oni-account:e2e .
docker compose -f docker/docker-compose.e2e.yaml --env-file docker/.env.e2e up -d --no-build --wait
npm run test:e2e
docker compose -f docker/docker-compose.e2e.yaml --env-file docker/.env.e2e down -v
```

Проверяются операции с пользователями, авторизация, обновление JWT, Redis, обработка событий Kafka, пополнение, списание, переводы и история транзакций.

## GitHub Actions

- integration — сборка и модульные тесты, проверка запуска Account.
- cross-service-e2e — сквозное тестирование сервисов.
- kubernetes — развёртывание в тестовом кластере и E2E.
- publish — публикация Docker-образа в GHCR после успешных проверок основной ветки.

Образ: `ghcr.io/knife1insteadofi/account:latest`.

Манифесты Kubernetes находятся в каталоге k8s.
