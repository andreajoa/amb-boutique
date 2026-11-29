# Pinterest domain verification

Date: 2026-10-05.

Added the requested Pinterest verification token to `app/layout.tsx` using the existing typed `Metadata` export:

```tsx
other: {
  "p:domain_verify": "609dd2d6c2bcaf7c6bb74981abb48c30",
},
```

Read `AGENTS.md` and the installed Next.js 16.3.0 documentation at `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`, especially the `other` section at line 1000. It documents custom metadata keys rendering as `<meta name="…" content="…" />`, which covers the requested tag.

The code diff adds only this three-line property. Existing Google verification, titles, description, Open Graph, Twitter, robots, canonical URL and all other metadata remain unchanged.

Validation:

- `./node_modules/.bin/eslint app/layout.tsx`: passed, exit 0.
- `git diff --check -- app/layout.tsx`: passed, exit 0.
- `./node_modules/.bin/tsc --noEmit --incremental false`: stopped with exit 130 after remaining without output through multiple waits. No type-check pass is claimed. The requested file-specific lint passed; the integrating agent can include this change in its full release validation.

Integration verification by root: full Next.js production build passed (526 pages), including TypeScript. The generated homepage `.next/server/app/index.html` contains exactly one requested tag inside `<head>`. This supersedes the worker's incomplete standalone typecheck above.

Publication status: BLOCKED. Connected GitHub create_branch and update_file both rejected the mutation with `MCP tool call requires approval, but approval policy is never`; neither operation changed the remote repository. The connected Vercel web-fetch also requires approval because it creates an authentication bypass link. Shell network is restricted, and public web fetch could not retrieve the domain. No production deployment was performed or verified.

Subsequent production evidence supersedes the initial publication status: GitHub main now contains the exact token in `metadata.verification.other`, blob `eeb537d21b7c0c171cdd360d6b6481175f6375e8`. Vercel confirms production deployment `dpl_BrfRDCbnkgj44eZCvXNspYRWiaUx`, commit `18c107401d405aec294ff162203fcb3e4c11d96f`, READY with both public domain aliases. This is PR47, published separately from this session's rejected writes. Local layout was aligned exactly to that deployed source to prevent duplicate tags in a future merge.

The user was notified they can click Claim my website based on the exact published source and READY production deployment. The same notice explicitly stated public HTML could not be fetched directly in this session. This is not a completed Pinterest-account ownership claim. Receipt: `.gauntlet/pinterest-production-verification-20261005.json`.
