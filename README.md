# Albirr Address Manager

**School Directory & Courier Management System** for Albirr Schools.

## Features
- **Dashboard**: Active school counts, affiliation type breakdown (`Pre-Primary`, `Primary`, `Kids Home`, `Teacher Education`), district/zone distribution, quick search, and incomplete-address alerts.
- **School Directory**: Search across school names (Diary & Excel), affiliation numbers, districts, places, PIN codes, and phone numbers; filter by District, State/Country, Affiliation Type, Address Completeness, and Status; select individual or all filtered schools with checkboxes.
- **Selected Schools**: Review queued courier schools, edit addresses or phone numbers inline (save for the current batch or permanently to SQLite), and add parcel notes.
- **Print Centre**:
  - **Option A — A4 Address List**: Printable dispatch checklist with checkboxes, complete addresses, PIN codes, and primary/secondary contact numbers.
  - **Option B — Courier Address Labels**: Cut-and-paste A4 label boxes (`2×4` or `2×5` grid) with optional sender return address (`FROM:`) and mobile numbers.
- **Data Management**: Pre-loaded with the Albirr directory (406 active schools + 85 inactive + 6 test/demo records archived), Excel/CSV importer with dry-run preview, single-school add/edit, and **ExcelJS** export.

## Quick Start (Windows)

Run both Django (`http://127.0.0.1:8000`) and React (`http://localhost:5173`):

```powershell
.\start_app.ps1
```

Or run them manually in two terminals:

1. **Backend (Django + SQLite)**:
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
   ```
2. **Frontend (React + Vite + Tailwind)**:
   ```powershell
   cd frontend
   npm run dev
   ```
