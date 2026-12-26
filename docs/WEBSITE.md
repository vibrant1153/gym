# Website editor

Open Admin → Website. Pages controls the home page and eight public pages. Photos changes the rotating banner and login screen. Gym profile and Branches still own the logo, address, map and contact information.

1. Select a page and language. English is the fallback. Use the arrows to move a page or item and the visibility checkbox to hide it. Add gallery photos with a descriptive title. Enter promotion dates in Gregorian format. The date range includes both ends in Addis Ababa time. Discounts are informational only.
2. Save draft stores all page edits privately. Preview saves first, then opens the draft for the signed-in admin. Hidden content and out-of-date offers stay hidden. Return through the browser Back button.
3. Publish replaces the public page collection together. Complete the gym profile and at least one branch first. Review all sample content and translations before publishing. Save photos separately. Photo changes on the Photos tab take effect immediately on save.
4. Use More on the desktop homepage or the mobile menu to visit the pages. Directions use Google Maps. Map tiles need internet access. The development site may show sample content before setup.

For each new installation, run `node --env-file=.env.local scripts/setup-settings.mjs`. Back up the private gym-settings and gym-photos buckets with the database. Drafts and published content use separate objects. Avoid simultaneous editing by multiple admins. Old images are retained to avoid breaking drafts and published pages. No automatic image deletion is performed.
