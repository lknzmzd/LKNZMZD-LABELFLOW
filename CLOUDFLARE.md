# Deploy LabelFlow with Cloudflare Workers Builds

The source is ready for a Git-connected Worker with static assets and an optional SQLite Durable Object. A static-only deployment serves the editor but cannot run the billing or team API.

| Setting | Value |
|---|---|
| Repository | lknzmzd/LKNZMZD-LABELFLOW |
| Worker name | lknzmzd-labelflow |
| Production branch | main |
| Root directory | Repository root, leave the field empty or use / |
| Build command | npm run check |
| Deploy command | npx wrangler deploy |
| Node | Set the build variable NODE_VERSION to 24 |
| Asset directory | ./dist, already set in wrangler.jsonc |
| Custom domain | labelflow.lknzmzd.com |
| Local-only features | No secrets required |
| Optional backend | ACCOUNTS, created by migration v1 on first deployment |

## Connect GitHub

1. In Workers & Pages, create a Worker from a Git repository. Select the GitHub account and grant access to this repository. For an existing Worker use Settings, Builds, Connect. Do not connect this repository to another product's Worker.
2. Enter the settings above. Keep automatic dependency installation enabled. The lockfile and package.json are at the root. Do not use npm run prepare. If the interface asks for a Pages output directory instead of a deploy command, switch to Workers Builds for the full backend.
3. Save and deploy. Cloudflare handles the Git build credentials. No Cloudflare token belongs in GitHub or client code. Check the generated workers.dev URL and /api/config. With no Stripe secrets the response should be {"billing":false}.
4. In Settings, Domains & Routes, add the custom domain labelflow.lknzmzd.com on your active lknzmzd.com zone. Let Cloudflare provision the DNS record and certificate. Resolve any existing record deliberately before replacing it. The configuration does not take over a hostname on first deploy.
5. Confirm the custom domain and German pages load. Test the sample and an actual printed sheet. Disable the workers.dev route and set workers_dev to false in wrangler.jsonc after the domain is verified, or restrict that route. Keep one public canonical origin.
6. Connect only main to production. Review each new change before merging. Roll back via Workers deployment history or revert the Git commit and rebuild. Do not delete the Durable Object binding or its migration during rollback.

## Optional paid plans and teams

Keep billing off during the first deployment. All local tools work without keys. Enabling the following settings changes access on SITE_ORIGIN only.

1. In Stripe test mode create two recurring monthly EUR prices, Pro at €7.99 and Business at €24.99. Configure the Stripe customer portal for payment updates and cancellation. Use test credentials first.
2. Set STRIPE_SECRET_KEY, PRO_PRICE_ID and BUSINESS_PRICE_ID as three Worker runtime secrets in Cloudflare. Do not enter these into the public repository, browser code or a build log. Use a separate staging Worker and update SITE_ORIGIN in its own configuration for tests. Keep production credentials separate.
3. Wallet and card details remain with Stripe Checkout. After a successful checkout, return to the same browser and site. The Worker verifies the checkout reference and subscription through Stripe. Save the private owner key in a password manager before leaving. The key controls billing and is the only login. Use Workspace to connect a second device. There is no automated recovery email. A closed checkout or lost browser storage before activation requires operator help via Stripe.
4. Business owners can issue and revoke distinct member keys and share layouts. Do not share the owner key. Access keys are bearer credentials. Only hashes are persisted by the Worker. Shared designs have a request cap of 120,000 bytes. Keep artwork small. There are limits of 50 team members and 50 shared layouts. Local product lists stay in the browser.
5. Each protected request checks the live subscription, without relying on webhook delivery. Free use in commercial mode includes 100 local labels per UTC month and two saved local templates. Pro usage is counted in the workspace up to 5,000 per UTC month. Business has no monthly cap. Generating print PDFs and exports counts even if the system print dialog is later canceled. Reprints of a downloaded file are not counted.
6. Local restrictions in a public browser application can be bypassed. They are a convenience, not tamper-proof licensing. Server-side controls protect team records and the paid usage ledger. Before selling, add account recovery and support procedures, configure rate limiting on /api/*, test cancellation, incomplete checkout and key loss, confirm terms, seller details, tax handling and privacy wording. Configure the correct support address in build.mjs and app.mjs. Live payments have not been tested or enabled.

## References

- [Git integration and builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
- [Static asset routing](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [Stripe Checkout](https://docs.stripe.com/api/checkout/sessions/create)
- [Stripe customer portal](https://docs.stripe.com/api/customer_portal/sessions/create)
