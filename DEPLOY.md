# Deployment Guide — GitHub Pages (Static Only)

This repository includes a GitHub Actions workflow at `.github/workflows/deploy-pages.yml` that builds and deploys **Albirr Address Manager** directly to **GitHub Pages** with zero backend server required.

## Live URL
Once enabled, your app will be live at:
**`https://yasarmalik5689-lgtm.github.io/ALBIRR-ADDRESS-MANAGER/`**

## One-Time Setup in GitHub
1. Open your repository on GitHub: `https://github.com/yasarmalik5689-lgtm/ALBIRR-ADDRESS-MANAGER`
2. Go to **Settings** → **Pages** (left sidebar).
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Go to the **Actions** tab and verify the **"Deploy Albirr Address Manager to GitHub Pages"** workflow finishes with a green checkmark (if needed, click **Re-run all jobs**).

## How Static Mode Works on GitHub Pages
- All **497 Albirr school records** (`406` active, `85` inactive, `6` test) are bundled inside the frontend build (`frontend/src/data/schoolsSeed.json`).
- Selections, manual typed addresses, inline edits, and Excel/CSV imports are stored in your browser's `localStorage` and can be exported anytime via **ExcelJS**.
- Running locally via `.\start_app.ps1` continues to use the Python Django + SQLite backend automatically.
