# Set up Google and Supabase in RL Studio

RL Studio works right away in guest mode, and the [online version](https://boorgoof.github.io/RL_studio/) does not offer accounts. This guide is for people who want to enable the cloud in **their own copy**, with their own Supabase project. In the examples, replace `boorgoof` with your GitHub username.

## 1. Create the database

1. Create a project in the [Supabase dashboard](https://supabase.com/dashboard). Choose the region and keep the database password in a password manager.
2. In **SQL Editor → New query** paste the content of [supabase/schema.sql](../supabase/schema.sql) and press **Run**.
3. In **Table Editor** check that `public.rl_workspaces` exists with **RLS enabled**. The `workspace_owner` policy compares the ID of the signed-in user with the owner of the row. The app uses the Supabase Data API for this table. Do not disable RLS.
4. In **Connect** or **Settings → API Keys** copy the **Project URL** and the **Publishable key** (it starts with `sb_publishable_`).

## 2. Allow the site addresses

In Supabase open **Authentication → URL Configuration**. Set **Site URL** to the actual public address. For example, with GitHub Pages and no custom domain, the expected address is `https://boorgoof.github.io/RL_studio/`.

In **Redirect URLs** add the addresses you will use, respecting upper and lower case and the final slash.

- `https://boorgoof.github.io/RL_studio/`
- `http://localhost:8000/` for local tests

If you open the site with an explicit `index.html`, also add the full address ending in `/index.html`. Avoid wildcards in production. Remove test addresses when you no longer need them.

## 3. Connect Google

1. In Supabase, in **Authentication → Providers** or **Sign In / Providers**, choose **Google**. Copy the **Callback URL** shown in the dashboard. It is normally `https://<project-ref>.supabase.co/auth/v1/callback`.
2. In the [Google Cloud console](https://console.cloud.google.com/auth/overview) create or select a project. In **Google Auth Platform** set the app name, the support email and the audience. For external users choose **External**. In **Testing** mode, add the test accounts to **Audience**.
3. In **Data Access** request only the basic sign-in data (`openid`, email and profile). In **Clients → Create client** choose **Web application**.
4. In **Authorized JavaScript origins** enter `https://boorgoof.github.io` and, for tests, `http://localhost:8000`. Here Google only wants the origin.
5. In **Authorized redirect URIs** paste the **Supabase Callback URL** from point 1. It is not the link to RL Studio.
6. Copy the Google **Client ID** and **Client secret** into the **Google** settings in Supabase. Enable the provider and save. Leave the sign-in methods you do not want to offer disabled.

## 4. Public configuration of the site

Leave [src/core/cloud-config.js](../src/core/cloud-config.js) empty. The build writes the configuration only into `public/`. The only data allowed is the Project URL (without the final slash) and the Publishable key. **Both will be readable in the browser.** The protection of user data depends on the RLS policies from section 1.

| Data | Where it goes |
| --- | --- |
| Project URL and `sb_publishable_…` key | Public build variables, or `.env.local` for tests |
| Google Client ID and Client secret | Supabase dashboard, Google provider |
| Database password | Your own password manager |
| `sb_secret_…` or `service_role` key | RL Studio does not need it. Do not use it in the app or in the build. |

The official Supabase JS 2.121.0 client is included in `assets/supabase.js` with its [license](../assets/supabase-license.txt). The build checks that it matches the npm package.

### GitHub Pages

1. In the repository choose **Settings → Secrets and variables → Actions → Variables**. With **New repository variable** create `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` using the two public values. Do not enter anything else. If you leave both empty, only guest access is available.
2. In **Settings → Pages → Source** choose **GitHub Actions**. Publishing from the root of the branch does not generate the configuration and does not select which files to publish.
3. After pushing your changes to GitHub and finishing the local tests, open **Actions → Publish RL Studio → Run workflow** on the `main` branch. The [workflow](../.github/workflows/pages.yml) runs the checks and publishes only `public/`. Publish again after changing the variables.

## 5. Test before publishing

Use Node.js 22 or later. From the root of the project, copy [.env.example](../.env.example) with the following command. Git ignores the local file.

```bash
cp -n .env.example .env.local
```

In `.env.local` enter only the two public values from section 4. Use these commands to prepare and serve only the site.

```bash
node scripts/build.cjs --local
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

The build requires that `public/` does not exist yet. If you have already generated it, move it out of the folder before running the command again. Do not serve the root of the repository, which also contains local files.

1. Open [localhost:8000](http://localhost:8000/) and create a guest project. Sign-in is only available with a valid configuration and over HTTPS or localhost. Opening the file directly uses guest mode.
2. Press **Sign in with Google** and complete the sign-in in the same tab. The first time, you will find an empty library, separate from the guest one.
3. Create a project and wait for **Saved to cloud**. Reload the page and check that the project is there. Try the same account on another device.
4. Press **Sign out**. Check that the guest project is still there. Try a second account and check that it cannot see the projects of the first.
5. To move a guest project, use **Export** as a guest, sign in and use **Import** on the home page. Signing in does not upload local projects automatically.
6. Publish the files on the branch chosen for Pages. Repeat the test at the public address. Before opening the service to everyone, publish the app in Google, check the consent requirements and provide a privacy notice. On GitHub Pages, sites of the same owner share the browser origin. For stronger separation use a dedicated domain.

## Saving and recovery

- **Guest**. The data stays in the localStorage of the browser for that origin. Another computer or domain has a different library.
- **Account**. One row per user holds the complete library, including images and diagrams. The configured limit is 5 MiB of JSON per library. The space available in the tab may set a lower limit. Every synced change rewrites the whole library. For heavy projects it would be worth storing images separately in the future.
- **Session**. Session credentials and pending changes are in sessionStorage. Use **Sign out** before leaving a shared computer. After closing the tab you may need to sign in again.
- **Several devices**. The library is loaded when you sign in or reload. There is no real-time collaboration. If there is a conflict, export the projects you changed, choose **Load cloud copy** and import the copies you want to keep.
- **Network error**. Keep the tab open, go back to **My projects** and press **Retry**. If the first load fails, RL Studio blocks cloud saves to protect the remote library. Keep JSON copies of important projects.
- **Privacy**. The RLS policy separates the accounts of the app. Whoever administers the database can access the data. Deleting a user from Supabase Auth also deletes their row, because of `on delete cascade`.

## Official documentation

- [Google sign-in with Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [API keys](https://supabase.com/docs/guides/api/api-keys)
- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
