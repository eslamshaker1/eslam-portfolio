# Deploy the portfolio

The public site is static: no framework, package install, or build command. Open `index.html` directly for the included offline preview. The hosted site reads `content/site.json`; the HTML snapshot is used if that request fails or if JavaScript is off. The snapshot reflects the original handoff, not edits made later through the CMS.

## One-time setup

1. Create a **private GitHub repository** in your own account with `main` as its main branch. Upload the site files and folders from this ZIP at the repository root. Keep `index.html`, `styles.css`, `site.js`, `_headers`, `assets/`, `content/`, and `admin/` at their current relative paths. Do not add other writers.
2. In your **Cloudflare** account, create a Pages project using [Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/), and select that repo and `main`. Set the framework preset to **None**, leave the build command blank, and set the output directory to `.` (repository root). If you do not need previews, disable preview branches. Confirm the production homepage and `/content/site.json` open on the assigned Pages URL.
3. In [Decap Turbo](https://decapcms.org/docs/turbo-getting-started/), create your own Free organization using your own email and password. Install its GitHub App for **only this repository**. Create one site with this repository, branch `main`, config path `admin/config.yml`, and the production address ending in `/admin/`. Do not invite anyone else. Keep your login, recovery details and password in your password manager, not in the site files.
4. Copy the site UUID from Turbo’s Overview and replace `REPLACE_WITH_TURBO_SITE_UUID` in `admin/config.yml`. Commit the change to `main`, wait for Pages to deploy it, then open `/admin/` and select **Login with Turbo**. The UUID identifies the site; it is not a password. See [Decap’s connection guide](https://decapcms.org/docs/turbo-connecting-a-site/).

## Make and check an edit

Open **Portfolio → Public website** in the editor. Open an entry to edit it, use the list controls to add, remove or reorder projects, and upload screenshots with the image picker. Click **Publish** to save to `main`. Wait for the Pages deployment to finish, then reload the public site. Project order follows the order in the form. Only add screenshots and details you can make public. Do not paste login details into the public contact fields.

Test with a reversible edit before sharing your link. Confirm the signed-in editor can publish and the public site updates; in a signed-out window, confirm the homepage loads and a non-owner cannot open the editor. If adding a custom domain later, add its production `/admin/` URL to Turbo too.

## What is private

Only the signed-in Turbo account with access to this site can use the editor; the static `/admin/` **sign-in screen** is reachable by URL by default. The public portfolio, its JSON and the images are intended to be seen by recruiters. The public page makes no CDN requests. Only the editor loads the pinned Decap CMS script, served from this site at `/admin/decap-cms-3.20.0.js`, and uses Turbo for sign-in.

If the sign-in screen itself must be hidden, add [Cloudflare Access application rules](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/app-paths/) on a Cloudflare-managed domain for both `/admin` and `/admin/*`, allowing only your account. Make sure the Pages origin and any preview addresses cannot still serve an unprotected copy of `/admin/` before calling the path private. Do not apply an Access rule to the public portfolio itself. Turbo access is still required to edit.
