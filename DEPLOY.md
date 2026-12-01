# Deploying Pawfect (backend on Render, front end on Vercel)

Do the steps in this order.

## 1. Email (Brevo) - needed BEFORE going live
Never run the live site with APP_ENV=dev: in dev mode the one-time codes are sent back to the
browser, so anyone could verify an email they do not own or reset someone else's password.
1. brevo.com > sign up (free) > add and verify a sender email address.
2. SMTP & API > API keys > generate a key. Keep it secret.

## 2. Backend on Render
1. Push the project to GitHub (the `.env` file is ignored by `.gitignore`; check it is not listed).
2. Render > New + > Blueprint > choose the repository. It finds `render.yaml`.
3. Fill the questions (secrets):
   - DB_HOST, DB_USER, DB_PASSWORD: Supabase > Connect > **Session pooler** (port 5432).
   - ALLOWED_ORIGINS: your front-end address, e.g. https://pawfect.vercel.app (no slash at the end).
     Several addresses can be separated by commas.
   - BREVO_API_KEY and MAIL_FROM_EMAIL (the sender you verified).
4. Deploy. When it is live, open  https://YOUR-SERVICE.onrender.com/health
   It must show {"status":"ok","database":"connected"}.
5. The free plan sleeps after 15 minutes without visits; the first request then takes about a minute.

## 3. Front end on Vercel (or any static host)
1. Vercel > Add New > Project > the same repository. Root Directory: `Frontend`. No build command.
2. Open `Frontend/api.js` and put your Render address on the PRODUCTION_API_URL line
   (the line right under LOCAL_API_URL). Commit and push; Vercel redeploys.
3. Go back to Render and make sure ALLOWED_ORIGINS has exactly the Vercel address.

## 4. Check
Open `https://YOUR-SITE/test-connection.html` - every line should be green.
Then register with a real email, receive the code, log in, add a pet.
Delete `test-connection.html` before presenting the site publicly if you like.
