# Gold Silver Archive — ئەرشیفی کڕینی ئاڵتوون و زیو

Desktop app (Electron + React + SQLite) for shops that **buy gold and silver** from people.

## What it does

- **کڕینی ئاڵتوون / زیو (new purchase)** — three steps: seller, pieces, finish. Enter moves to the next field and Kurdish digits work:
  - Seller: full name, **several phone numbers**, ID number, address, job.
  - Seller pictures: **person photo, ID front, ID back, fingerprint** (file, camera, drag & drop, or Ctrl+V paste).
  - The store the seller bought the items from before (name, phone, address, old receipt number + picture).
  - Items: gold or silver, type, karat/purity, **code** (filled automatically when left empty), **weight (gram or kilo)**, price, amount, note, and **many pictures per item**.
  - Totals: gold weight, silver weight, total amount paid.
  - Save (Ctrl+S), save & print, browse previous/next purchase, open by number.
- **کڕینەکان (dashboard)** — search by name / phone / item code / number, gold/silver filter, date range, totals, column chooser, full report print.
- **فرۆشیاران (sellers)** — every seller is saved automatically. Typing a name or phone in the purchase form finds earlier sellers with their pictures. A seller who has purchases cannot be deleted.
- **Fingerprint reader** — ZKTeco USB readers. Install the 64-bit ZKFinger SDK / driver from ZKTeco on the shop computer (it provides `libzkfp.dll`). On the seller step the customer only touches the reader. The connection is `src/main/fingerprintWorker.js`; only the picture is saved, never a fingerprint template.
- **Print** — A4 receipt (Kurdish by default, or Arabic) with shop header from Settings, seller photo/ID/fingerprint, item table with thumbnails, seller declaration, signature + fingerprint boxes. Optional extra page with all item pictures.
- **Gear next to کڕینی نوێ** — show or hide every field (only for users who may open the settings). A hidden field disappears from the form, the sellers page, the list and the receipt; saved data is kept. New fields must be added to `src/renderer/src/utils/fields.js`.
- **Settings** — shop name, logo, address, phones, declaration text printed on the receipt, users & permissions, backup.

## Data safety

- Database and pictures are stored in the app data folder (`%APPDATA%/GoldSilverArchive`).
- A copy of the database is saved automatically once a day (last 14 days) in `auto-backups`.
- Full backups also copy all pictures into a `<backup name>_images` folder next to the backup file. Keep the file and the folder together.
- Pictures are compressed before saving and only removed from disk when no purchase or seller uses them.

Default login: `admin` / `123` (change it in Settings → Users).

## Updates

- Every push to `main` makes GitHub build, check and publish a new version (`.github/workflows/release.yml`). Work on another branch until it is tested.
- Installed apps check GitHub when they start and every hour, download in the background and ask before installing ("later" installs when the app is closed). Without internet nothing changes.
- An update replaces only the program. Data and pictures stay in `%APPDATA%/GoldSilverArchive`, and the first start of every new version first saves a full copy in `auto-backups` (`before-v…`).
- Rules for future changes: never rename the data folder (`src/main/paths.js`), never drop or rewrite tables on start, only add new tables or columns.

## Development

The development database is in `dev-data/` and is never committed.

```bash
npm install
npm run dev        # run in development
npm run build:win  # build the Windows installer
```
