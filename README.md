# Smart Department File Management & Tracking System (MERN)
React + Bootstrap · Node/Express · MongoDB · Tesseract.js OCR (English + Hindi, case no. + petitioner detection) · Multer · ExcelJS · PDFKit

## Run on your PC (two terminals)
```
npm run setup                      # installs server + client (once)
cd server && copy .env.example .env   # then edit .env (JWT_SECRET, MONGO_URI)
npm run seed                       # from the main folder, once: creates admin + employee users
npm run dev:server                 # terminal 1  (API :5000)
npm run dev:client                 # terminal 2  (open http://localhost:5173)
```
Logins: `admin/admin123`, `employee/emp123` (or the passwords you put in `.env` before seeding). Change them in **My account**.
Phone on same Wi-Fi: `http://<PC-IP>:5173`.

## Run as one server (office PC / hosting)
```
npm run setup && npm run build
npm start                          # app + API together at http://localhost:5000
```
Hosting (Render etc.): Build command `npm run setup && npm run build`, Start command `npm start`, set env vars from `.env.example`. Photos: set `UPLOAD_DIR` to a persistent disk, otherwise they are lost on redeploy. Use MongoDB Atlas for the database.

## Features
- Dashboard: total / available / outgoing / returned / pending returns + full movement history.
- File going out / return with phone camera, OCR auto-fill (case no. such as WP, WA, CONC, MCRC; petitioner name; subject), manual correction, auto date-time, photo proof (compressed before upload).
- Rules: no duplicate outgoing entry (DB-level unique index), file becomes Available only on recorded return, returns matched to the open outgoing record.
- Search by file no., name, employee, department + file history. Reports (daily out/return, employee-wise, pending) to Excel and PDF.
- Security: admin/employee roles, bcrypt + JWT, disabled users are blocked immediately, login lockout after 8 failures, private photo storage, audit log of every action.
- Admin: add users, reset passwords, enable/disable, change role. Everyone: change own password.

## API (`/api`, Bearer token except login)
| Method | Path | Role | Purpose |
|---|---|---|---|
| POST | /auth/login | public | Login |
| POST | /auth/change-password `{oldPassword,newPassword}` | any | Change own password |
| GET/POST | /users | admin | List / create users |
| PATCH | /users/:id `{active,role,password,name,designation,mobile}` | admin | Edit, disable, reset password |
| GET | /audit | admin | Last 200 audit entries |
| POST | /movements/out (multipart) | any | Record outgoing file (409 if already out) |
| GET | /movements/active?fileNumber= | any | Open outgoing record |
| POST | /movements/return (multipart) | any | Close record, mark Available |
| GET | /movements?page= | any | Movement history |
| GET | /images/:name | any | Secure photo |
| GET | /files/search?type=&q= | any | Search (fileNumber, fileName, employee, department) |
| GET | /files/:id/history | any | History of one file |
| GET | /dashboard | any | Counts + pending |
| GET | /reports/:type?date=&employee=&format= | admin | daily-out, daily-return, employee, pending; json/xlsx/pdf |

## Test checklist
1. Admin creates an employee. 2. Scan cover in File going out → OCR fills fields → save. 3. Same file number again → blocked. 4. File return → matched card → save → Available. 5. Return again → blocked. 6. Search + history. 7. Reports Excel/PDF. 8. Disable the employee → their next action is refused. 9. Audit log shows all steps.
