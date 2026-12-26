# Owner settings and branches

For a fresh installation run `node --env-file=.env.local scripts/setup-settings.mjs` after the core database migrations. The private gym-settings bucket is already provisioned for the current installation.

Open /admin and use Gym settings. Provide a logo (PNG, JPEG or WebP up to 2 MB), gym name, accent color, public contact phone, optional HTTPS social profiles and at least one active branch. Enter latitude and longitude in decimal degrees. Include days and opening hours in the hours field. Each branch needs a unique name, address and Ethiopian contact number. Add the second branch and save once.

Save and publish writes live settings. Refresh the admin page and verify both branches, change the public phone and replace the logo. Check Home → Hours for the branch selector, hours, contact and directions. Deactivate an unused branch to hide it without removing its history. Verify login still uses the original phone. Never use real customer information for previews.

The public snapshot in private Storage contains branding and branch details. Only active branches are returned to visitors. Postgres holds branch IDs and core fields. These writes are separate. After a failed save retry the same form before reloading and check both stores before handover. Avoid simultaneous edits. Back up both. Development displays demo content before setup. Production requires completed setup with ALLOW_DEV_LAB unset.
