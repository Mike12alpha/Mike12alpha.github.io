# mike12alpha.github.io

Personal portfolio site for **Mubashir Hussain** — General Manager, AI engineer, product & program leader.

Live at **https://mike12alpha.github.io**

## What this is

A single self-contained `index.html`. No build step, no framework, no dependencies to install.
Everything (CSS, JS, favicon) is inline; the only external request is Google Fonts.

To preview locally, just open `index.html` in a browser.

## Deploying

This repo must be named exactly `Mike12alpha.github.io` for the clean root URL.

```bash
git add -A
git commit -m "Update portfolio"
git push
```

Then in **Settings → Pages**, set *Source* to `Deploy from a branch`, branch `main`, folder `/ (root)`.
First deploy takes a minute or two; later pushes go live in ~30 seconds.

## Editing

Everything lives in `index.html`, in document order:

| Section | What's in it |
|---|---|
| `<head>` | Title, meta description, Open Graph tags |
| `:root` in `<style>` | Colour tokens — change `--accent` to reskin the whole site |
| `#top` | Hero: name, rotating role line, intro, stat strip |
| `#now` | Three current roles |
| `#tracks` | The two-column technical / leadership split |
| `#capabilities` | Filterable skill list — add a `<span class="sk" data-t="tech\|biz" data-c="…">` |
| `#work` | The "one rule" callout on how AI ships safely, six in-depth project cards (`.card`), then every other project in grids (`.m`) grouped by kind |
| `#path` | Experience timeline |
| `#credentials` | Education and certifications |

The rotating hero roles are the `roles` array at the top of the `<script>` block.

### Content rules

- Most of the work shown is private. Describe what a system does and how it is built, never what is inside it.
- Never name a client or employer. Use a description instead ("a Lahore technology firm", "a Dubai PropTech SaaS").
- Only list numbers that can be checked against the code (models, tests, routes).
- Mark team builds as team builds.

## Custom domain

Add a file named `CNAME` containing just your domain (e.g. `mubashirhussain.com`),
point a `CNAME` DNS record at `mike12alpha.github.io`, then set the domain in Settings → Pages.
