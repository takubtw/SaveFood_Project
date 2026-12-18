# SaveFood test plan

| Test | Steps | Expected result |
|---|---|---|
| Registration success | Register with valid name, email and strong password | Account is created |
| Duplicate registration | Register the same email again | HTTP 409 and clear error |
| Wrong password | Login with an incorrect password | HTTP 401 |
| Missing token | Request GET `/api/products` without Authorization | HTTP 401 |
| Invalid token | Send an invalid Bearer token | HTTP 401 |
| Add product | POST valid product data | HTTP 201 and saved product |
| Missing product name | POST without name | HTTP 400 |
| Invalid quantity | POST quantity 0 | HTTP 400 |
| Invalid expiry | POST invalid expiry date | HTTP 400 |
| Update product | PUT an existing product | Updated product returned |
| Delete product | DELETE an existing product | Success message |
| External API | Search a common food name | Open Food Facts results or clear 502 error |
| AI with pantry | POST `/api/ai/recipes` with pantry items | Recipe suggestions based on ingredients |
| AI empty pantry | POST with no ingredients and no saved products | HTTP 400 |
| Data persistence | Refresh after adding an item | Product remains in PostgreSQL |
| Admin permission | Request `/api/admin/messages` as normal user | HTTP 403 |
