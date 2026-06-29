# Smart LMS + OKM Intelligence Layer

A full local Smart LMS starter project using:

- Node.js + Express MVC REST API
- PostgreSQL for core LMS records
- Prisma ORM
- Kafka for LMS event streaming
- Python OKM service with spaCy NLP parsing
- Neo4j for smart graph intelligence and recommendations

## Architecture

```text
Vue / React / Mobile Client
        |
        v
Node.js Express LMS REST API
        |
        +--> PostgreSQL: users, courses, lessons, quizzes, enrollments, progress
        |
        +--> Kafka topic: lms.events
                 |
                 v
          Python OKM Service
          spaCy triple extraction
                 |
                 v
             Neo4j Graph
             smart recommendations
```

## Run everything with Docker

```bash
docker compose up --build
```

The first run may take several minutes because Docker downloads images and the OKM service downloads the spaCy model.

## URLs

```text
LMS API:        http://localhost:5000
Neo4j Browser:  http://localhost:7474
PostgreSQL:     localhost:5432
Kafka Host:     localhost:9092
```

Neo4j login:

```text
Username: neo4j
Password: password123
```

## Seeded users

```text
Admin:
email: admin@smartlms.local
password: Admin@123

Instructor:
email: instructor@smartlms.local
password: Instructor@123

Student:
email: student@smartlms.local
password: Student@123
```

## Health check

```bash
curl http://localhost:5000/health
```

## Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@smartlms.local","password":"Student@123"}'
```

Copy the returned token.

## Emit sample OKM events from existing LMS seed data

```bash
docker compose exec lms-api npm run emit:sample
```

Then check OKM logs:

```bash
docker compose logs -f okm-service
```

## Get smart recommendations

Replace `TOKEN_HERE` with the login token.

```bash
curl http://localhost:5000/api/smart/recommendations/me \
  -H "Authorization: Bearer TOKEN_HERE"
```

## Complete a lesson

```bash
curl -X POST http://localhost:5000/api/progress/complete-lesson \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN_HERE" \
  -d '{"lessonId":"LESSON_ID_HERE"}'
```

## Useful Neo4j query

```cypher
MATCH (a:Entity)-[r:ACTION]->(b:Entity)
RETURN a, r, b
ORDER BY r.timestamp DESC;
```

## API Modules

```text
/api/auth
/api/courses
/api/enrollments
/api/progress
/api/quizzes
/api/smart
```

## Clean reset

```bash
docker compose down -v
```

## Local API development without Docker for Node

Start infrastructure only:

```bash
docker compose up -d lms-postgres okm-zookeeper okm-kafka okm-neo4j okm-service
```

Then:

```bash
cd lms-api
cp ../.env.example .env
npm install
npx prisma db push
npm run seed
npm run dev
```
