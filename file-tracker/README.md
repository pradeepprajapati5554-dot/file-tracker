# Smart Department File Management & Tracking System (MERN)

React (Vite) + Bootstrap · Node/Express · MongoDB (Mongoose) · Tesseract.js OCR (runs in the browser, English + Hindi) · Multer · ExcelJS · PDFKit

## Folder structure
```
file-tracker/
├── server/  src/{index,models,auth,routes,seed}.js · uploads/ (created at runtime, private) · .env.example
└── client/  src/{main,App,api,ocr,components}.jsx · src/pages/{Login,Dashboard,Capture,Search,Reports,Admin}.jsx
```

## Install & run
Requires Node 18+ and MongoDB running locally (or an Atlas URI).
```bash
cd server && cp .env.example .env     # set JWT_SECRET and MONGO_URI
npm install && npm run seed && npm run dev      # API on :5000
cd ../client && npm install && npm run dev      # UI on :5173
```
Seeded logins: `admin / admin123`, `employee / emp123`. **Change them** (Admin → Users & audit, then stop using the defaults).

**Mobile:** run the client on the same Wi-Fi and open `http://<PC-IP>:5173` on the phone. The camera button uses the phone's native camera (`capture="environment"`), which works over plain HTTP. For production, serve over HTTPS.

## How it works
- **File going out:** capture cover → OCR fills File No./Name/Department/Subject (editable) → enter name, designation, mobile → server stamps date/time, stores photo, creates the register entry, sets file to *Outgoing*.
- **File return:** capture cover → OCR → file number is matched live to the open outgoing record → on submit the same record is closed with return time + photo and the file becomes *Available*.
- **Rules enforced on the server:** a unique partial MongoDB index allows only one *Outgoing* movement per file (no duplicate entries, even with simultaneous requests); the file status becomes *Available* only inside the return endpoint; a return only succeeds against an existing outgoing record (atomic update, so it cannot be applied twice).
- **Security:** JWT login (12h), bcrypt passwords, role checks (reports, users, audit = admin only), photos are stored outside any public folder and served only to logged-in users, every login/out/return/export/user change is written to the audit log.
- **OCR tips:** best with the cover page flat, well lit, with labels like "File No:", "Subject:", "Department:" (or Hindi equivalents). Adjust the patterns in `client/src/ocr.js` to match your department's cover format. The first scan downloads language data (needs internet).

## API (all under `/api`, header `Authorization: Bearer <token>` except login)
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /auth/login `{username,password}` | public | Returns token + user |
| GET/POST | /users | admin | List / create users |
| GET | /audit | admin | Latest 200 audit entries |
| POST | /movements/out (multipart: photo, fileNumber, fileName, department, subject, employeeName, designation, mobile, ocrText) | any | Record outgoing file (409 if already outgoing) |
| GET | /movements/active?fileNumber= | any | Open outgoing record for a file (404 if none) |
| POST | /movements/return (multipart: photo, fileNumber, ocrText) | any | Close outgoing record, mark Available |
| GET | /movements?page= | any | Complete movement history (paginated) |
| GET | /images/:name | any | Secure photo download |
| GET | /files/search?type=fileNumber\|fileName\|employee\|department&q= | any | Search files |
| GET | /files/:id/history | any | Movement history of one file |
| GET | /dashboard | any | Totals + pending returns (older than RETURN_DUE_DAYS) |
| GET | /reports/:type?date=&employee=&format=json\|xlsx\|pdf | admin | type = daily-out, daily-return, employee, pending |

## Manual test checklist
1. Log in as admin → create an employee. 2. Employee: File going out with a photo → appears in Dashboard as Outgoing. 3. Try going out again with the same file number → blocked (409). 4. File return with the same number → matched card shows the employee; submit → status Available. 5. Try returning again → "No active outgoing record". 6. Search by each field and open history. 7. Admin → Reports → view, Excel, PDF. 8. Admin → Audit log shows every step.
