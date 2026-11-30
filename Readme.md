# URL Shortener (Lab 6)

Сервіс скорочення посилань на Express.js 5 і PostgreSQL. API описане в `openapi.yaml` (design-first), сервер і база працюють у Docker.

## Вимоги

- Docker Desktop (Docker Engine + Docker Compose)
- Git

## Запуск

1. Клонувати репозиторій:
   ```bash
   git clone https://github.com/jacobstxt/lab_6_url_shortener_express.git
   cd lab_6_url_shortener_express
   ```
2. Створити `.env` з шаблону і вписати свої значення:
   ```bash
   cp .env.sample .env
   ```
   ```env
   DB_HOST=db
   DB_PORT=5432
   DB_USER=shortener
   DB_PASSWORD=your_password
   DB_NAME=shortener
   NODE_DOCKER_PORT=8080
   ```
3. Запустити сервер і базу:
   ```bash
   docker compose up --build
   ```

Під час першого запуску PostgreSQL створює базу і виконує `db/init.sql`.

## Адреси

| Адреса | Що там |
|---|---|
| http://localhost:8080/docs | Swagger UI |
| http://localhost:8080/openapi.json | специфікація OpenAPI |
| http://localhost:8080/health | стан сервера і бази |
| http://localhost:8080/api/v1/links | API посилань |
| http://localhost:8080/{code} | перехід за коротким посиланням |

## API

| Метод і шлях | Дія |
|---|---|
| `POST /api/v1/links` | створити посилання (`url`, необов'язковий `alias`) |
| `GET /api/v1/links` | перелік посилань |
| `GET /api/v1/links/{code}` | інформація про посилання |
| `PATCH /api/v1/links/{code}` | змінити оригінальну адресу |
| `DELETE /api/v1/links/{code}` | видалити посилання |
| `GET /{code}` | перехід (302) і підрахунок переходу |

Повний опис операцій, полів і кодів стану є в `openapi.yaml` і на сторінці `/docs`.

## Зупинка

```bash
docker compose down            # контейнери видаляються, дані зберігаються в томі db-data
docker compose down --volumes  # видаляє також базу даних
```

## Перевірка специфікації

```bash
npx @redocly/cli lint openapi.yaml
```