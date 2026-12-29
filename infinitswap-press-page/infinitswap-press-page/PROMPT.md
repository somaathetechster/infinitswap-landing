# Add the Press and media page

You are in the `infinitswap-landing` repo. The website is `apps/web` (Next.js). The page is already designed, written and tested. **Install it, prove it works, and stop.** Don't redesign it, rewrite the words or tidy the code.

This package holds:
- `files/`: new files only. The five sky pictures may already be in the repo from another branch. They are the same files
- `pictures/`: what the page must look like on a computer and a phone

## What it is
A new page at `/press`:
1. Download all logos (one zip), or pick a shape and colour and download that one file
2. Descriptions of Infinitswap that people can copy
3. When they can use the logo, when to ask first, and who to email
4. The full brand guidelines, **to read on the page only**

## Rules
- Work on `main`. No new branch, no pull request. **Don't push.** I push it myself.
- Commit only the files for this job, by name. Never `git add .` or `git add -A`.
- No co-author or attribution lines in the commit.
- No new packages. Don't touch `package.json`, the lockfile, `next.config.js`, `.env` files, or any `/kyc`, `/account-recovery`, `/payment-complete` or `/compliance` file.
- **Never add a download, PDF or link to a file of the brand guidelines**, and never add the big media kit, the fonts pack or the icon pack to `public`. The logos are the only download.

## Steps
1. Run `git status` and `git branch`. If there is unfinished work, or you are not on an up-to-date `main`, stop and tell me what you see.
2. Check that `components/site/SiteChrome.tsx`, `components/site/site.css` and `public/site/hero-wide.webp` exist in `apps/web`. The page needs them. If one is missing, stop and tell me.
3. Copy `files/apps/web/` into `apps/web/`. It adds `app/press`, `components/press`, `public/press` and five pictures in `public/site/sky`. If any of the first three already exists, stop and tell me.
4. In `components/site/SiteChrome.tsx`, in the footer's Company list, add this right after "Campus ambassadors":
   `<a href="/press">Press and media</a>`
5. In `app/sitemap.ts`, add this right after the `/campusambassador` line:
   `['/press', 0.5],`
6. In `apps/web`, run `pnpm exec next build`. It must finish with no errors.
7. Run `pnpm exec next start`, open `/press` in a real browser and do the checks.
8. Commit as `Add press and media page`. Then stop.

## Checks
At 360, 390, 768, 1024, 1440 and 1920 wide:
- It matches `pictures/computer.jpg` and `pictures/phone.jpg`. There are no console errors and nothing scrolls sideways. At 360, compare with `/about`: if both are about 6 px too wide, that is the older footer email problem, not this page. Tell me and leave it.
- **Download all logos** saves `infinitswap-logos.zip`. It opens, and has five folders and a START HERE file.
- **Logo picker:** try every shape with every colour. The picture changes, the background suits it, and every download button gives a real file.
- It works with the keyboard alone: Tab, arrow keys and Enter, and you can always see where you are.
- Both **Copy** buttons copy the right words.
- **See the brand guidelines** jumps to them. The dark bar of links sticks to the top while you read, and each link goes to its section.
- With reduced motion switched on, nothing in the guidelines moves.
- The footer link appears on `/`, `/about` and `/press`, and works on a phone.
- `/`, `/personal`, `/business`, `/developers` and `/kyc` look the same as before.
- Search `apps/web/public`: there is no brand guidelines PDF in it.

If something fails, make the smallest fix and tell me what you changed.

## Report back
In plain words: each check as pass or fail, the commit number, the list of files in the commit, and the exact command for me to push.
