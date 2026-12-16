# Image Haus
## pinterest style app (basic MVP)

Sign up, create folders, upload images into them, browse each folder as a gallery, and open any image on its own page. Installable as a PWA.

**Stack:** React + Vite + TanStack Query + React Router, BEM Sass — Node + Express — MySQL (8+ or MariaDB 10.2+). No Docker needed.

## Run it on Windows

1. Install Node 20+ and MySQL (or XAMPP/MariaDB) and make sure it is running.
2. Copy `server/.env.example` to `server/.env`, then set `DB_PASSWORD` and a long random `JWT_SECRET`:
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
3. From this folder (re-run `db:setup` when updating - it only adds the new tag tables):
   ```
   npm run setup      # installs root, server and client dependencies
   npm run db:setup   # creates the database and tables
   npm run dev        # API on :4000, app on http://localhost:5173
   ```

## Test the PWA / production mode

The service worker only runs in a production build:
```
npm run build
set NODE_ENV=production&& npm start     (PowerShell: $env:NODE_ENV="production"; npm start)
```
Open http://localhost:4000 and use the browser's Install option. (Chrome treats `localhost` as secure; a real deployment needs HTTPS.)

## How it works

- **Auth:** bcrypt-hashed passwords, JWT stored in an httpOnly cookie (7 days). Every folder and image is scoped to its owner.
- **Uploads:** Multer (memory) → Sharp. Each image is auto-rotated, stripped of EXIF/GPS, saved as a WebP (max 2400px) plus a 600px WebP thumbnail in `server/uploads/`. Width/height are stored so the gallery doesn't jump while images load.
- **Names & tags:** every image has a name (defaults to the file name) and up to 20 tags, edited on its page. Tags are per-user, lowercase, autocompleted, and cleaned up when no image uses them. In a folder you can search by name and click tag chips to filter (an image must have all selected tags); filters live in the URL, e.g. `/folders/3?tag=sunset&tag=beach`.
- **Routes:** `/` folders · `/folders/:id` gallery · `/images/:id` single image (← → keys move between images, Esc goes back).

## API

| Method | Path | |
|---|---|---|
| POST | `/api/auth/signup` `/login` `/logout` | |
| GET | `/api/auth/me` | current user |
| GET / POST | `/api/folders` | list / create |
| GET / PATCH / DELETE | `/api/folders/:id` | folder + its images |
| POST | `/api/folders/:id/images` | multipart field `images` (up to 12) |
| GET / PATCH / DELETE | `/api/images/:id` | image + prev/next ids; PATCH takes `title`, `description`, `tags` |
| GET | `/api/tags` | your tags with counts |

## Layout

```
server/  src/{index,db,config,utils}.js  routes/  middleware/  schema.sql  scripts/setup-db.js
client/  src/{api,components,hooks,pages,styles}
```
