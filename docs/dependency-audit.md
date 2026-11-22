# Phase 00 dependency audit

The Studio 1.0 and Explorer 1.1 blueprints agree on the baseline. Explorer's manifest supplies exact patches and tool versions where the blueprint specifies a release series. Studio owns its dependency tree.

| Component | Exact version |
| --- | --- |
| Node.js LTS / npm | 26.13.1 / 11.20.0 |
| Next.js / eslint-config-next | 16.4.6 |
| React / React DOM | 19.3.1 |
| Tailwind CSS / Tailwind PostCSS plugin | 4.3.5 |
| MapLibre GL JS | 6.18.0 |
| Zustand | 5.1.0 |
| TanStack React Query | 5.107.1 |
| Lucide React | 1.74.0 |
| TypeScript / ESLint | 6.0.3 / 9.39.5 |
| Node type declarations | 26.6.6 |
| React / React DOM type declarations | 19.3.0 |

Exact-version npm registry metadata was available for each package. Next accepts Node 20.9 or later and React 19. React DOM 19.3.1 accepts React ^19.3.1. Under the pinned tools, npm's dry run with engine-strict and strict-peer-deps resolved the combined tree. See the [phase report](phase-00-verification.md) for the clean installation and build results.

The Windows x64 archive matched SHA-256 `e2edda75bfb089654705cf65a13b58933bfd5f57148e8ebda916f58a2474f1f7`. The extracted runtime identified itself as Lithium LTS and included the pinned npm. The workstation default of Node 24.13.0 and npm 11.6.2 requires a project-local PATH override. [Official checksums](https://nodejs.org/dist/v26.13.1/SHASUMS256.txt)

The registry also listed Tiptap 3.34.0 and React Flow 12.12.1. Rich text belongs to its authoring phase. Genealogy is outside the Studio MVP. Geospatial tools and their versions will be evaluated in Phase 01.
