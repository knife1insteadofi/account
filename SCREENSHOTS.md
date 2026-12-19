# Демонстрация глав 3–5

## Глава 3. Redis

1. В Account открой GET /user/search. Укажи login = student и limit = 1. Сними ответ с items и total. Если база пустая, сначала создай пользователя через POST /user.
2. Выполни POST /auth/login в Auth с логином student. Скрывай пароль, заголовок Authorization и оба токена на снимках.
3. В CMD из корня проекта запусти команду ниже. Введи пароль Redis из docker/.env в скрытом приглашении. Сними UUID пользователя и оставшееся время жизни записи. При ответе -2 повтори вход. Ключ хранится 900 секунд.

~~~cmd
docker compose --project-directory docker exec redis redis-cli --askpass
GET user:student
TTL user:student
exit
~~~

## Глава 4. Операции

1. Через GET /user выбери двух разных пользователей. Сохрани их UUID и начальные балансы. В пустой базе создай две записи с разными логинами, телефонами и почтой.
2. Открой POST /transaction. Замени A на UUID отправителя. Удали поле recipient для пополнения.

~~~json
{"userId":"A","transactionType":"DEPOSIT","amount":100}
~~~

3. Выполни перевод. Замени A и B на реальные UUID.

~~~json
{"userId":"A","recipient":"B","transactionType":"TRANSFER","amount":30}
~~~

4. Проверь GET /user/{id} для каждого. Относительно начала у A прибавилось 70, у B прибавилось 30. Сними оба баланса и GET /transaction с фильтром userId.
5. Попробуй списать у A больше текущего баланса через WITHDRAWAL без recipient. Итоговый статус FAILED, баланс прежний. Отрицательная сумма отклоняется ещё до создания операции с HTTP 400.

## Глава 5. Kafka

1. В полном режиме повтори пополнение на 10. Сними ответ POST с INPROGRESS и тот же UUID через GET /transaction/{id} после обработки. Ожидается COMPLETED.
2. Посмотри последние события в двух темах. После чтения до конца команда может завершиться по тайм-ауту. Сопоставь идентификаторы в обеих темах.

~~~cmd
docker compose --project-directory docker exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:9092 --topic transaction.saved --from-beginning --timeout-ms 5000
docker compose --project-directory docker exec kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server kafka:9092 --topic balance.changed --from-beginning --timeout-ms 5000
~~~

## Сборка и тестирование

Сними список контейнеров в Docker Desktop. В GitHub открой Actions, выбери успешную проверку ветки main. Для отчёта полезны список шагов cross-service-e2e, вывод Run cross-service E2E и список подов в Deploy infrastructure and APIs. На снимках не должно быть содержимого .env.


Для E2E также сделай скрин зелёного задания cross-service-e2e и вывода шага Run cross-service E2E с PASS и итогом теста.
