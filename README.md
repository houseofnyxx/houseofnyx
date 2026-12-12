# House of Nyx

The Sapphire Conservatory is a static GitHub Pages site. The layout, interactions, studio and decorative SVGs are adapted with permission from [Junipurrr](https://github.com/s0ftreset/Junipurrr). The story catalog, links, music and archivist portrait belong to this edition.

## Updating the collection

Edit content.js or open Creator desk in the footer. The desk saves drafts in the current browser. Export content.js and commit the replacement to publish edits. Reload after publishing and check the published preview. The adult prompt controls display only. Everything in the repository is public.

The worlds list contains individual stories. Collections group stories by worldId. Notes appear on the writing desk. Gallery items link to storyId. The historical category uses the inherited fandom key. The dispatches dialog uses the graveyard list.

Scene requests go to the configured Formspree inbox. Handles and permission to credit the sender are optional. Leave the playlist blank to play the original waltz.

For local testing run python3 -m http.server 8000 from this directory. Open the local server in your browser. No build is needed.

## Public profile refresh

Run `python tools/sync.py` with Playwright and its Chromium browser installed. CHROME_BIN can specify an alternate Chromium executable. The script reads public profile pages, matches creation UUIDs, and updates content.js. Compare the result with the live profile before committing. Missing existing entries, incomplete pagination, or duplicate IDs require manual review. Existing editorial text, saved story IDs and adult flags are preserved. New bots use the public introduction. Assign their world, mood and subtitle in the creator desk as needed. Stats are the sum of individual public creation message counts.

## Readers’ Gallery and poll

The site sends links and votes to the Formspree inbox under distinct subjects. Review permission and artist credit before publishing. Save approved art in assets/ and add an entry to approvedArt in community.js with image, title, alt and credit. Never publish raw submissions. Tally votes from the vote field grouped by poll. Change data-poll in index.html for a new ballot. The browser reminder is not a server-side voting restriction.
