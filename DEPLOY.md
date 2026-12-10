# Putting Okashi online (Netlify)

## The quick way: Netlify Drop (no code tools needed)

1. Go to https://app.netlify.com/signup and make a free account (signing up with GitHub or email is fine). Doing this first means your site stays online for good instead of expiring.
2. Unzip `okashi-site.zip`. You'll get a folder called `okashi-site` with `index.html`, `assets`, `fonts` and `pages` inside.
3. Go to https://app.netlify.com/drop and drag the whole `okashi-site` folder onto the page.
4. Wait a few seconds. Netlify gives you a link like `https://random-name-123.netlify.app`. That's your public site.
5. Rename it: open the project in Netlify, go to **Project configuration → Change project name** (it may be called "Site configuration" or "Change site name"), and type something like `okashi`. Your link becomes `https://okashi.netlify.app` if that name is free.

### Updating the site later (new fonts or pages)

1. Put the files into the `okashi-site` folder: fonts into `fonts/`, page images into `pages/` (named `a.webp` … `z.webp`).
2. In Netlify, open your project and go to the **Deploys** tab.
3. Drag the updated `okashi-site` folder onto the "drag and drop" area at the bottom of that tab. Same link, new version.

## Optional: your own domain

In the project, go to **Domain management → Add a domain** and follow the steps. Netlify tells you which DNS records to set at your domain registrar.

## Later, if you want automatic deploys from GitHub

Put the source code (`okashi-source.zip`) in a GitHub repository, then in Netlify choose **Add new project → Import an existing project → GitHub** and pick it. The included `netlify.toml` already tells Netlify to run `npm run build` and publish `dist`. Every change you push then goes live on its own.
