# achald.me

Personal portfolio and resume site for Achal Desai, with a live, breakable model of [a trading backend](https://github.com/achaldesai/algo-trade-app) and [a Go interpreter](https://github.com/achaldesai/GoInterpreter) running in the browser. Built with [Next.js](https://nextjs.org) (App Router), Tailwind v4, [shadcn/ui](https://ui.shadcn.com), and [Base UI](https://base-ui.com).

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see it.

## Content

All page content — profile, skills, experience, projects — lives in a single file: [`lib/data.ts`](./lib/data.ts). Section components under `components/sections/` just render it; edit content there rather than in the components. The same data feeds:

- `/resume`, a printable resume page
- `/resume.json`, the resume in [JSON Resume](https://jsonresume.org) format

The project sections are sourced from the GitHub repos, not the resume.

## Interactive parts

- **Trading model** — `lib/simulator.ts` is a framework-free model of the trading service's safety rules. `components/simulator/` draws it.
- **Interpreter** — the Go code compiled to WebAssembly, run in a Web Worker through `lib/interpreter-client.ts`. It downloads only when someone presses Run. To rebuild it (needs Go): `bash scripts/build-interpreter-wasm.sh`.

## Updating the resume

1. Drop the new PDF into `public/`.
2. Run `/sync-resume` in Claude Code to regenerate `profile`, `skillGroups`, and `experience` in `lib/data.ts` from it (see `.claude/commands/sync-resume.md`).
3. Review the diff (`git diff lib/data.ts`) and commit.

## Theming

Dark mode is the default (via [`next-themes`](https://github.com/pacocoursey/next-themes)); light mode is a toggle in the header.

## Deployment

The site is a static export (`next build` writes it to `out/`), hosted in a private S3 bucket behind CloudFront. The AWS setup is a [CDK](https://aws.amazon.com/cdk/) stack in [`infra/`](./infra).

Pushes to `main` deploy through [GitHub Actions](./.github/workflows/deploy.yml): it builds the site, uploads it, clears the CloudFront cache and checks every public URL. It signs in to AWS with a short-lived token, so there are no stored AWS keys, and its role can only publish files and clear the cache.

Changes to `infra/` are deployed by hand, with an AWS admin sign-in:

```bash
cd infra
npm ci
npm test
npx cdk diff
npx cdk deploy
```

The visit count in the footer comes from `/api/visits`. CloudFront passes it to API Gateway and a [Lambda function](./infra/functions/visits/index.mjs), which keeps the count in DynamoDB. A browser counts once a day, remembered in its local storage, so there are no cookies and the database holds only the total. Without the API, as in `next dev`, the footer just leaves the count out.

The workflow reads the stack's outputs from repository variables:

| Variable | Value |
| --- | --- |
| `AWS_DEPLOY_ROLE_ARN` | the `DeployRoleArn` output |
| `SITE_BUCKET` | the `BucketName` output |
| `DISTRIBUTION_ID` | the `DistributionId` output; deploys are skipped until it is set |
| `SITE_URL` | the address to check after a deploy |

The domain is registered at Namecheap, and its nameservers point to the Route 53 zone in the stack, so DNS changes are made in [`infra/lib/site-stack.ts`](./infra/lib/site-stack.ts):

- The root records are aliases to CloudFront. Route 53 sends each visitor to a nearby location, which Namecheap's own ALIAS record didn't.
- The mail records belong to [ImprovMX](https://improvmx.com), which forwards the domain's email.
- The DMARC record tells mail services to reject email sent as `@achald.me`, because the domain only receives email. Set up DKIM before sending from it.
- The certificate's validation CNAME stays for good, because renewals check it.
- The zone is kept if the stack is deleted. A new one would get different nameservers, which would have to be entered at Namecheap (the `NameServers` output).
