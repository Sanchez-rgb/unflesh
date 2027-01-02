# Unflesh React shell build

Run `npm ci` then `npm run build` from `site-src`. The static site in the parent directory is generated with server-rendered React and hydrated by the production browser bundle. Original service, work and inquiry markup is sourced from `content.html`, which is the prior Unflesh baseline. Existing standalone demos, media and working interaction scripts remain unchanged.

Template adaptation: Foundry by tailthemes (MIT, cfdc5a64ab378122124d8e2ffc039f60109de3e4). Components: official free React Bits SpotlightCard, AnimatedContent and FadeContent; Lucide React, React and GSAP. See licenses and `../THIRD_PARTY_NOTICES.txt`. No Pro assets or key are required. Do not add paid sources, source maps or credentials to this public repo. 

Deployment: generated `index.html` and `shell-assets/` go to the repository root with existing static assets. No hosting changes or server required. For local testing serve the parent directory over HTTP.
