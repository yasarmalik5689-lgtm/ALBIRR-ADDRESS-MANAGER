# Free Hosting Guide (GitHub + PythonAnywhere + Vercel)

## 1. Backend on PythonAnywhere (Free Tier · Persistent SQLite)
1. Create a free account at [pythonanywhere.com](https://www.pythonanywhere.com) and open a **Bash** console.
2. Clone your GitHub repository:
   ```bash
   git clone https://github.com/yasarmalik5689-lgtm/ALBIRR-ADDRESS-MANAGER.git
   cd ALBIRR-ADDRESS-MANAGER/backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py seed_albirr
   python manage.py collectstatic --noinput
   ```
3. In the **Web** tab on PythonAnywhere:
   - Click **Add a new web app** → **Manual configuration** → **Python 3.12** (or latest available).
   - Set **Source code**: `/home/<your-username>/ALBIRR-ADDRESS-MANAGER/backend`
   - Set **Virtualenv**: `/home/<your-username>/ALBIRR-ADDRESS-MANAGER/backend/.venv`
   - Edit the **WSGI configuration file** to point to `config.wsgi`:
     ```python
     import os
     import sys

     path = '/home/<your-username>/ALBIRR-ADDRESS-MANAGER/backend'
     if path not in sys.path:
         sys.path.insert(0, path)

     os.environ['DJANGO_SETTINGS_MODULE'] = 'config.settings'
     os.environ['DJANGO_ALLOWED_HOSTS'] = '<your-username>.pythonanywhere.com'
     os.environ['CORS_ALLOWED_ORIGINS'] = 'https://<your-vercel-app>.vercel.app'
     os.environ['DJANGO_DEBUG'] = 'False'

     from django.core.wsgi import get_wsgi_application
     application = get_wsgi_application()
     ```
   - Click **Reload** on the Web tab.

## 2. Frontend on Vercel (Free Tier · Auto-deploys from GitHub)
1. Sign in to [vercel.com](https://vercel.com) with GitHub and click **Add New Project** → select `ALBIRR-ADDRESS-MANAGER`.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable:
   - `VITE_API_URL` = `https://<your-username>.pythonanywhere.com`
4. Click **Deploy**.
5. Copy your live `https://<your-vercel-app>.vercel.app` URL into `CORS_ALLOWED_ORIGINS` in PythonAnywhere's WSGI file and click **Reload**.
