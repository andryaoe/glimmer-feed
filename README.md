# ✦ Glimmer — A Vertical Social Feed of Good Things

Built for [poidh Bounty #1627](https://poidh.xyz/base/bounty/1627).

Glimmer is a TikTok-style vertical social feed dedicated exclusively to real, verifiable positive stories—scientific breakthroughs, nature recoveries, random acts of kindness, and everyday community moments.

## Features
- **TikTok-Style Photo Mode:** Full-screen vertical snap scrolling with Ken Burns motion, optional generative ambient audio, and 4 dynamic typography templates overlaid on HD photography.
- **Responsive Layout:** Fixed bottom navbar on mobile and fixed left sidebar on desktop.
- **Zero-Account Social Layer:** Browse, applaud, comment/reply, share, save locally, and pledge real-world actions via **"Pass It On" (Ripples)** without creating an account.
- **Community Drops:** Visitors can share good moments or verified links (`+ Share Good`), protected by automatic keyword moderation and community flagging.
- **Anti-Bait & Transparency Log:** Every 3 hours, GitHub Actions fetches global RSS feeds + iNaturalist public wildlife records, filters out clickbait, corporate PR, and "Orphan Crushing Machine" stories, and logs rejected headlines publicly at `/info`.
- **Dynamic Open Graph Previews:** Unique shareable `/story/[id]` URLs with dynamically rendered OG cards referencing poidh bounty `#1627`.

## Tech Stack
- **Frontend:** Next.js 14 (App Router), Tailwind CSS, Lucide Icons
- **Database:** Supabase (PostgreSQL + Row Level Security)
- **Automation:** GitHub Actions (`scripts/fetch-stories.mjs`)
- **Hosting:** Vercel
