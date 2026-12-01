# DARK IBRAHIM — Portfolio Website (v5)

My personal portfolio website. It shows who I am, what I do, my
certification, and all 15 of my open-source security tools.

Live site: https://darkibrahim193-tech.github.io/

## What is inside

| File | What it is |
| --- | --- |
| `index.html` | The whole page: text, links, and structure |
| `style.css` | All the design: colours, layout, mobile rules |
| `script.js` | Small interactions: typing terminal, mobile menu, project filter |
| `logo.jpg` | My logo photo (used in the header and hero) |
| `sitemap.xml` | Helps Google find the site |
| `.gitignore` | Tells Git which files to ignore |

No frameworks, no trackers, no build step. Open `index.html` in any
browser and the site works. The only outside resource is Google Fonts
(Bricolage Grotesque, IBM Plex Sans, JetBrains Mono) — if it fails to
load, the site falls back to system fonts and still looks fine.

## How to put it live on GitHub Pages

You need a GitHub account and a repository named
`<your-username>.github.io` (for me: `darkibrahim193-tech.github.io`).

**First time — create the repository:**

1. Go to https://github.com/new
2. Repository name: `darkibrahim193-tech.github.io`
3. Choose **Public**
4. Click **Create repository**

**Upload these files:**

1. On the new repository page, click **uploading an existing file**
2. Drag all the files from this folder (`index.html`, `style.css`,
   `script.js`, `logo.jpg`, `sitemap.xml`) into the upload area
3. Click **Commit changes**

**Turn on GitHub Pages:**

1. Go to the repository **Settings** → **Pages** (left menu)
2. Under **Build and deployment**, set Source to **Deploy from a branch**
3. Set Branch to **main** and folder to **/ (root)**
4. Click **Save**

Wait 1–2 minutes, then open https://darkibrahim193-tech.github.io/
— your site is live.

**Update the site later:**

1. Edit the file you want to change (`index.html` for text,
   `style.css` for design, `script.js` for behaviour)
2. Upload the changed file to the same repository (same steps as
   above) — it replaces the old version
3. Wait 1–2 minutes and refresh the live site

## Important — do not remove

The file `index.html` contains a Google Search Console verification
tag (`google-site-verification`). Never remove it — it proves to
Google that this site is yours.

## Note

All tools on this site are for educational purposes and authorized
penetration testing only. Test only systems you own or have written
permission to test.

© DARK IBRAHIM — WE DEFEND, NOT DESTROY
