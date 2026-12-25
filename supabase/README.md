# Eerah accounts: setup

Everything here fits Supabase's free plan. Accounts stay hidden in the app until step 5.

1. **Create the project.** supabase.com → New project → name `eerah`, Free plan. Save the database password somewhere safe; the app never needs it.
2. **Create the table.** SQL Editor → New query → paste all of `setup.sql` → Run. Run it again whenever that file changes; your users' data is kept.
3. **Set the addresses.** Authentication → URL Configuration:
   - Site URL: `https://mopip6667-ui.github.io/underline/`
   - Redirect URLs: add that same address, and `io.github.mopip6667ui.eera://auth`
4. **Turn on email.** Supabase's built-in sender only reaches your own team and sends 2 emails an hour, so connect a Gmail account (free):
   - In that Google account, turn on 2-Step Verification, then create an **App password**.
   - Authentication → Emails → SMTP Settings → enable custom SMTP. Host `smtp.gmail.com`, port `465`, username and sender = the Gmail address, password = the app password, sender name `Eerah`.
   - Authentication → Emails → Templates. In **Confirm signup** and **Reset password**, replace the body with:
     `<h2>Your Eerah code</h2><p style="font-size:28px"><b>{{ .Token }}</b></p><p>If you didn't ask for this, ignore this email.</p>`
   - Authentication → Rate Limits: custom SMTP starts at 30 emails an hour. Raise it before launch.
   - Authentication → Providers → Email: keep **Confirm email** on and set the minimum password length to 8.
5. **Connect the app.** Put the project URL and the **publishable (anon)** key in `account-config.js`. Never the secret / service_role key.

## Seeing your users

Authentication → Users lists name, email, ID, sign-up date and last login. For saved-card counts too, run this in the SQL Editor:

```sql
select u.raw_user_meta_data->>'full_name' as name, u.email, u.id, u.created_at as joined, u.last_sign_in_at as last_login,
       coalesce(jsonb_array_length(d.saved), 0) as saved_cards
from auth.users u left join public.user_data d on d.user_id = u.id order by u.created_at desc;
```

## Book requests

People search about 62,000 free books in the app (Project Gutenberg's catalogue). When they ask for one, the **Requested books** job on GitHub (runs about every 20 minutes, only from the `main` branch) downloads it, turns it into reader format and adds it to `data/texts/`. It needs no secret key. Limit: 5 requests per person per day.

## Pro and the free plan

Full books are for Eerah Pro. The free plan includes 2 a month, from the Library or by request, and people keep the ones they pick. A request holds one of the 2 for 7 days; if the book can't be added, it comes back after that. The count resets on the 1st (UTC). To change the number, edit `free_books_per_month()` in `setup.sql` and run the file again.

There is no way to buy Pro in the app yet. To give someone Pro by hand (yourself, testers, reviewers):

```sql
insert into public.plans (user_id, pro_until) select id, now() + interval '1 year' from auth.users where email = 'someone@example.com'
on conflict (user_id) do update set pro_until = excluded.pro_until;
```

Books that aren't free are only recorded. To see what people want most:

```sql
select title, count(*) as people, max(created_at) as latest from public.book_requests where gutenberg_id is null group by title order by people desc, latest desc;
```

## Google and Apple buttons (optional, later)

Each button appears in the app by itself once its provider is on under Authentication → Providers. Callback for both: `https://<project-id>.supabase.co/auth/v1/callback`.

- **Google:** Google Cloud console → OAuth client (Web application).
- **Apple:** needs a Services ID and a Sign in with Apple key. The secret made from the key has to be renewed every 6 months or Apple login stops working.
- On iPhone, don't turn on Google without Apple (App Store guideline 4.8).
- Before turning on Apple: Apple also expects its login to be revoked when an account is deleted. `delete_account()` doesn't do that yet.

## Free plan

A free project pauses after a week with no activity. The app keeps working without it (nobody can log in or sync until you press Restore in the dashboard).
