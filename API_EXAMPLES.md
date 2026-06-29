# Smart LMS API Examples

## 1. Login student

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student@smartlms.local","password":"Student@123"}'
```

## 2. List courses

```bash
curl http://localhost:5000/api/courses
```

## 3. Enroll in course

```bash
curl -X POST http://localhost:5000/api/enrollments/COURSE_ID \
  -H "Authorization: Bearer TOKEN_HERE"
```

## 4. Complete lesson

```bash
curl -X POST http://localhost:5000/api/progress/complete-lesson \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN_HERE" \
  -d '{"lessonId":"LESSON_ID"}'
```

## 5. Smart recommendations

```bash
curl http://localhost:5000/api/smart/recommendations/me \
  -H "Authorization: Bearer TOKEN_HERE"
```

## 6. Student graph summary

```bash
curl http://localhost:5000/api/smart/graph/me \
  -H "Authorization: Bearer TOKEN_HERE"
```
