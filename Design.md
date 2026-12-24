# GLC Support Dashboard — Design System (`Design.md`)

> **Classification Key**: Throughout this document, claims are explicitly tagged as:
> - **Existing**: Directly verified in the Figma `Support Dashboard` page (`1510:86281` in `GLC Re-Design`) or the local Next.js codebase.
> - **Inferred**: Strongly indicated by layout structure or repeated usage, but not explicitly named as a token.
> - **Recommended**: Proposed standard or improvement not currently implemented.
> - **Unverified**: Cannot be confidently established from available evidence.

---

## Table of Contents

1. [Design System Overview](#1-design-system-overview)
2. [Application Architecture](#2-application-architecture)
3. [Design Tokens](#3-design-tokens)
4. [Color System](#4-color-system)
5. [Typography System](#5-typography-system)
6. [Layout System](#6-layout-system)
7. [Component Library](#7-component-library)
8. [Navigation Patterns](#8-navigation-patterns)
9. [Forms & Validation](#9-forms--validation)
10. [Icons & Assets](#10-icons--assets)
11. [Motion & Interaction](#11-motion--interaction)
12. [Responsive Guidelines](#12-responsive-guidelines)
13. [Accessibility Guidelines](#13-accessibility-guidelines)
14. [Page & Screen Patterns](#14-page--screen-patterns)
15. [Design Consistency Audit](#15-design-consistency-audit)
16. [Implementation Guidelines](#16-implementation-guidelines)
17. [New Screen Creation Guidelines](#17-new-screen-creation-guidelines)
18. [AI Development Rules — Mandatory for All New Screens](#18-ai-development-rules--mandatory-for-all-new-screens)
19. [Reference Appendix](#19-reference-appendix)

---

## 1. Design System Overview

### Purpose
This document is the single source of truth for the **Green Land Capital (GLC) Support Dashboard** UI. It reverse-engineers the complete visual language, layout architecture, component specifications, and design tokens from the Figma `Support Dashboard` page (`1510:86281`) alongside the current Next.js codebase configuration.

//Design system

### Design Philosophy & Visual Identity (**Existing**)
- **Calm Institutional Fintech**: High-trust, low-noise light-mode workspace built around crisp white elevated cards (`#FFFFFF`), soft cool-slate/cool-gray canvases (`#F6F9FC`, `#F3F4F6`), and a signature **GLC Cerulean Blue** (`#2780C4`) primary action and data-visualization accent.
- **Generous Corner Radii & Soft Glassmorphism**: Cards consistently use large radii (`24px`–`32px`), pill controls use `9999px` (`full`), and floating headers/modals/overlays use translucent white fills (`rgba(255,255,255,0.4)`–`0.85`) paired with `backdrop-filter: blur(12px)` or `blur(32px)` and subtle white inner borders.
- **High-Contrast Dark Anchor**: The **Prioritized Action Queue** header (`#0F2A3F`) introduces a deep slate-navy contrast band with monospace telemetry micro-copy (`Menlo`) and italic accent typography.

### Core Principles
1. **Surface Separation via Luminance & Subtle Borders**: Avoid heavy drop shadows on standard cards; rely on `#FFFFFF` cards over `#F6F9FC` / `#F3F4F6` canvases with `1px` `#EAEEF3` or translucent `#FFFFFF` borders.
2. **One Primary Accent**: Reserve `#2780C4` for active navigation indicators, primary CTAs, active tabs, and primary chart series.
3. **Tabular & Hierarchical Clarity**: Use `Plus Jakarta Sans` for headings, KPI numerals (`36px`), and data content; use `Inter` for sidebar navigation and compact micro-badges.

### How to Use This Document
- **Before writing UI code**, read Sections 3–7 and Section 18 (`AI Development Rules`).
- **When building a new screen**, select a matching template from Section 14 and reuse documented tokens and component specs.
- **Do not treat items tagged `Recommended` as `Existing`** until they are intentionally adopted in code.

---

## 2. Application Architecture

### Technology Stack (**Existing** — Local Codebase)
| Layer | Technology | Version | Source |
| :--- | :--- | :--- | :--- |
| Framework | Next.js (App Router, Turbopack) | `16.5.1` | `package.json` |
| UI Library | React / React DOM | `19.3.1` | `package.json` |
| Language | TypeScript (`strict: true`) | `^5` | `package.json`, `tsconfig.json` |
| Styling | Tailwind CSS + `@tailwindcss/turbopack` | `4.3.3` | `package.json`, `src/app/globals.css` |
| Icons | `lucide-react` | `^1.91.0` | `package.json` |
| Linting | ESLint + `eslint-config-next` | `^10` / `16.5.1` | `package.json` |

### Styling & Theme Configuration (**Existing** — Local Codebase)
- `src/app/globals.css` uses Tailwind v4 `@import "tailwindcss";` and `@theme inline` with starter variables (`--background: #ffffff`, `--foreground: #171717`, `--font-sans: var(--font-geist-sans)`, `--font-mono: var(--font-geist-mono)`).
- `src/app/layout.tsx` currently loads `Geist` and `Geist_Mono` from `next/font/google`.
- **Gap**: No dashboard routes, shared UI components, or GLC design tokens have been implemented in `src/` yet. `Plus Jakarta Sans` and `Inter` are used in Figma (`get_fonts`) but not yet wired in `src/app/layout.tsx`.

### Figma Source Inventory (`Support Dashboard` Page `1510:86281`) (**Existing**)
15 top-level frames exist on the `Support Dashboard` page (plus 1 section title text node `1772:37154`), representing **10 distinct screens/states**:

| # | Frame Name | Node ID(s) | Dimensions | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `GLC Support technical dashboard` | `1772:37155` (primary), `1772:40074`, `1825:77225` | `1440×1661` (`1825:77225`: `1440×1773`) | Main Support Overview: 3 KPI cards, 4 analytics charts, Prioritized Action Queue, Footer |
| 2 | `GLC Support Dashboard > Tickets` (All Open) | `1772:37800` | `1440×913` | Ticket Management Console — Tab 1 (`All Open (142)`) active |
| 3 | `GLC Support Dashboard > Tickets` (Non-Tech) | `1772:38017` | `1440×913` | Ticket Management Console — Tab 2 (`Non-Technical / Ops (118)`) active |
| 4 | `GLC Support Dashboard > Tickets` (Tech Esc) | `1772:38234` | `1440×913` | Ticket Management Console — Tab 3 (`Technical Escalations (24)`) active |
| 5 | `GLC Support Dashboard > Tickets` (SLA Risk) | `1772:38440` | `1440×913` | Ticket Management Console — Tab 4 (`SLA Risk`) active |
| 6 | `GLC Support Dashboard > Tickets > Detailed` | `1772:39611` | `1440×1024` | Ticket Thread + AI Intelligence Suggestion + Right Intelligence Drawer |
| 7 | `GLC Support Dashboard > Tickets > Create Manual Ticket` | `1772:38703` | `1440×989` | 2-section form (Submitter Identity + Issue Classification) + Sticky Footer |
| 8 | `GLC Support Dashboard > Tickets > Create Manual Ticket > Ticket Created` | `1772:38637` | `1440×913` | Success confirmation modal (`768×699.8`) with SLA gauge & ticket ID |
| 9 | `GLC Support Dashboard > Conversations` (Inbox) | `1772:38853` | `1440×1164` | Live Omnichannel Inbox (3-pane: Active Queue, Chat Thread, Live Investor Context) |
| 10 | `GLC Support Dashboard > Conversations` (Investors 360) | `1772:39099` | `1440×1061` | Investors view (`Investors` nav active): 4-quadrant Bento (Velocity, Allocation, Ledger, 360 Dossier) |
| 11 | `GLC Support Dashboard > Reports` | `1772:39363` | `1280×1725` | Reports & Analytics Hub: Floating Command Pill, 2×2 Bento Matrix, Export Ledger Table |
| 12 | `GLC Support Dashboard > Reports > Create Custom Report` | `1772:39815` | `1280×1024` | Custom Report Builder Modal (`800×537`) over alternate portal shell |
| 13 | `Support Admin` | `1772:40006` | `1440×1128` | Support Agent Profile & Settings (Banner, Personal Details, Alerts toggle, Logout) |

---

## 3. Design Tokens

> **Important (**Existing**)**: Figma `get_styles` returned `0` saved paint/text/effect/grid styles, and `get_variable_defs` returned `0` variables inside `Theme-variables` (`Light-mode`). All token names below are **Recommended** semantic mappings for the **Existing** hardcoded Figma values.

### Recommended CSS Custom Properties (`globals.css` / `@theme inline`)
```css
:root {
  /* Brand */
  --color-primary: #2780C4;
  --color-primary-deep: #00629E;       /* Alternate primary in Conversations/Reports */
  --color-primary-tint: #EAF3FB;       /* Active nav item, trend pill bg */
  --color-primary-soft: #6FB1E0;       /* Dark-header accent & telemetry text */
  --color-primary-muted: #A9C2D6;      /* Dark-header secondary text */

  /* Surfaces */
  --color-bg-canvas: #F6F9FC;          /* Dashboard canvas */
  --color-bg-canvas-alt: #F3F4F6;      /* Tickets, Conversations, Reports canvas */
  --color-bg-surface: #FFFFFF;         /* Cards, Sidebar, Inputs */
  --color-bg-surface-subtle: #FCFCFD;  /* Nested card / hover-like surface */
  --color-bg-thread: #F4F5F7;          /* Ticket Detailed thread canvas */
  --color-bg-chat: #FAFAFA;            /* Conversations thread canvas */
  --color-bg-dark-header: #0F2A3F;     /* Prioritized Action Queue header */

  /* Borders */
  --color-border-default: #EAEEF3;     /* Sidebar, Header, Card dividers */
  --color-border-subtle: #E8EDF2;      /* Table header divider */
  --color-border-input: #E1E5EF;       /* Support Admin input border */
  --color-border-neutral: #C6C7BD;     /* Create Manual Ticket / Reports dividers */

  /* Text */
  --color-text-primary: #0F2A3F;
  --color-text-heading-alt: #2D3622;   /* Conversations / Ticket Created headings */
  --color-text-secondary: #5C7488;     /* Nav items, table subtext */
  --color-text-muted: #8A9AAB;         /* Overlines, timestamps, axis labels */
  --color-text-slate: #64748B;

  /* Semantic */
  --color-urgent: #D14B4B;
  --color-urgent-bg: #FCEDED;
  --color-pending: #C99016;
  --color-pending-bg: #FBF3DC;
  --color-success: #2F8F5C;
  --color-success-bg: #E8F4EC;

  /* Radii */
  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-2xl: 20px;
  --radius-3xl: 24px;
  --radius-4xl: 28px;
  --radius-card: 32px;
  --radius-full: 9999px;

  /* Z-Index (**Recommended** — not defined in Figma) */
  --z-base: 0;
  --z-sticky: 20;
  --z-header: 30;
  --z-drawer: 40;
  --z-modal-backdrop: 50;
  --z-modal: 60;
}
```

---

## 4. Color System

### Brand Palette (**Existing**)
| Role | HEX | Opacity Variants Observed | Usage Context |
| :--- | :--- | :--- | :--- |
| Primary Brand (`GLC Blue`) | `#2780C4` | `1.0`, `0.93`, `0.76`, `0.50`, `0.45`, `0.29`, `0.18`, `0.10` | Active nav text/icon, primary CTA buttons, active tab pill, KPI values/trends, chart bars & arcs, chat bubble (`Investor`) |
| Primary Deep | `#00629E` | `1.0` | Send button & active queue action in `Conversations`, primary accents in `Create Manual Ticket` |
| Primary Tint | `#EAF3FB` | `1.0` | Active sidebar item background (`207×39.5`), KPI trend badge background, user ID chip |
| Primary Soft | `#6FB1E0` | `1.0` | `· live · queue` label, italic `Action Queue` accent, live pulse dot |
| Dark Surface | `#0F2A3F` | `1.0`, `0.05` (`rgba(15,42,63,0.05)`) | Action Queue dark header (`1.0`); Reports inner list items (`0.05`) |

### Neutral & Surface Palette (**Existing**)
| Surface / Neutral | HEX | Opacity | Usage Context |
| :--- | :--- | :--- | :--- |
| Pure White | `#FFFFFF` | `1.0`, `0.9`, `0.85`, `0.8`, `0.7`, `0.6`, `0.4`, `0.2`, `0.05` | Cards, Sidebar, Modals, Glassmorphic overlays |
| Subtle White | `#FCFCFD` | `1.0` | Nested containers, secondary card fills |
| Off-White Chat | `#FAFAFA` | `1.0` | `Conversations` center message canvas |
| Canvas (Dashboard) | `#F6F9FC` | `1.0` | `GLC Support technical dashboard` main background |
| Canvas (Console) | `#F3F4F6` | `1.0` | `Tickets`, `Conversations`, `Reports`, `Create Manual Ticket` background |
| Canvas (Thread) | `#F4F5F7` | `1.0` | `Tickets > Detailed` thread background |
| Canvas (Admin) | `#F2F2F2` | `1.0` | `Support Admin` page background |
| Alt Portal Surface | `#F1F3FF` / `#F9F9FF` | `1.0` | `Tickets > Detailed` chat input (`#F1F3FF`); `Create Custom Report` shell |
| Warm Stone Bubble | `#F0EDEA` | `1.0` | `Conversations` agent message bubble & composer input |

### Text Colors (**Existing**)
| Role | HEX | Opacity | Usage Context |
| :--- | :--- | :--- | :--- |
| Primary Ink | `#0F2A3F` | `1.0` | Card titles, KPI numbers (`142`, `1.8 Hrs`, `96.4%`), table primary text |
| Primary Ink (Alt) | `#111111` | `1.0`, `0.6` | Chart axis labels (`0.6`), donut legend titles (`1.0`) |
| Heading Dark Olive | `#2D3622` | `1.0` | `Live Omnichannel Inbox`, `Ticket Successfully Created` |
| Heading Charcoal | `#18210E` | `1.0`, `0.5` | `Reports & Analytics Hub` headings & icons (`0.5`) |
| Secondary Slate | `#5C7488` | `1.0` | Inactive sidebar nav labels/icons, secondary descriptions |
| Muted Cool Gray | `#8A9AAB` | `1.0` | `WORKSPACE` overline, `01`/`02`/`03` indices, table headers, timestamps |
| Neutral Muted | `#94A3B8` / `#64748B` | `1.0` | `CONTEXT SUBJECT` overline, `Conversations` subtext |
| Inverse | `#FFFFFF` | `1.0` | Primary button labels, active tab labels, dark-header text |

### Semantic Colors (**Existing**)
| State | Text / Stroke HEX | Background HEX | Usage Context |
| :--- | :--- | :--- | :--- |
| Urgent / Error / Danger | `#D14B4B` | `#FCEDED` | Action Queue `URGENT` badge, `Pending Bank Contact` pill, `resolve` outline button |
| Error (Alt) | `#EF4444` / `#E74C3C` | `#F92222` @ `0.08` | `Tickets` SLA Risk dot (`#EF4444`), `Support Admin` Logout button (`#F92222@0.08`) |
| Pending / Warning | `#C99016` | `#FBF3DC` | Action Queue `PENDING` badge, `resolve` warning outline |
| Warning (Alt) | `#F39C12` | `#F39C12` @ `0.10` | `Reviewing Ledger` & `Awaiting Manual Override` pills in `Tickets` |
| Success / Verified / Handoff | `#2F8F5C` | `#E8F4EC` | Action Queue `HANDOFF` badge, `VERIFIED` KYC pill, `resolve` success outline |
| Success (Alt) | `#27AE60` | — | `WhatsApp` origin icon in `Tickets` |
| Info / Escalated | `#2780C4` | `#EAF3FB` | `Escalated to Dev Team` pill, `Platinum Member` pill |

### Border Colors (**Existing**)
- **Default Divider**: `#EAEEF3` (`1px`) — Sidebar right border, Header bottom border, Footer top border, ActionQueue outer border.
- **Table Header Border**: `#E8EDF2` (`1px` bottom).
- **Glass Border**: `#FFFFFF` at `0.5`–`0.8` opacity (`1px`) — Tab bar, floating footer pill, modals, Intelligence Drawer.
- **Admin Input Border**: `#E1E5EF` (`1px`).
- **Neutral Hairline**: `#C6C7BD` (at `0.1`–`1.0` opacity) & `#E5E2DE` (`Conversations` center pane).

---

## 5. Typography System

### Font Families (**Existing** — verified via `get_fonts`)
| Family | Weights Observed | Usage |
| :--- | :--- | :--- |
| `Plus Jakarta Sans` | `400` (408×), `500` (231×), `600` (124×), `700` (58×), `800` (4×) | Primary UI font: page titles, KPI numbers, card headings, tables, forms, modals, charts |
| `Inter` | `400` (58×), `500` (111×), `500 Italic` (3×) | Sidebar navigation, `WORKSPACE` overline, nav count badge (`142`), Action Queue header (`Prioritized Action Queue`), footer metadata |
| `Menlo` | `400` (12×) | Monospace telemetry tags (`· live · queue`, `view all`) in Action Queue |
| `Poppins` | `700` (1×) | Figma canvas section header only (`Support Dashboard`, `1000px`) — **not used in UI** |

### Type Scale & Text Styles (**Existing**)
| Style Name | Family | Size | Weight | Line Height | Letter Spacing | Case | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **KPI Display** | `Plus Jakarta Sans` | `36px` | `500` | `52px` (`1.44`) | `-0.97px` | Original | KPI card hero numbers (`142`, `1.8 Hrs`, `96.4%`) |
| **Modal / Page Hero** | `Plus Jakarta Sans` | `24px` | `600` | `32px`–`34px` | `0` | Original | `Ticket Management Console`, `Live Omnichannel Inbox`, `Personal details`, `Create Custom Report` |
| **Section Heading** | `Plus Jakarta Sans` | `18.37px` (rec: `18px`) | `500` | `27.55px` (`1.5`) | `-0.4px` | Original | `Prioritized Action Queue` (`Inter` in Figma) |
| **Card Title** | `Plus Jakarta Sans` | `16px`–`16.7px` | `400`–`500` | `19.2px`–`24px` | `0` to `-0.63px` | Original | `Support & Compliance`, `Escrow Transfer Rejected`, `Ticket Activity Overview` |
| **Body / Input** | `Plus Jakarta Sans` | `14px` | `500`–`600` | `21px` (`1.5`) | `0` | Original | Table primary cells (`Arjun V.`, `Fund transfer rejected`), chat messages |
| **Button / Tab / Nav** | `Inter` / `Plus Jakarta Sans` | `13px` | `500`–`600` | `19.5px` (`1.5`) | `-0.08px` / `0` | Original | Sidebar nav items, filter tabs, `#TKT-8901` IDs, KPI labels |
| **Supporting / Subtitle** | `Plus Jakarta Sans` | `12px` | `400`–`500` | `16px`–`18px` | `0` | Original | Card subtitles (`Volume vs. resolution rate.`), tier subtext (`Platinum`), dates |
| **Table Header** | `Plus Jakarta Sans` | `11px` | `700` | `16.5px` (`1.5`) | `0.55px` | `UPPER` | `TICKET ID`, `SUBMITTER`, `ISSUE`, `ORIGIN`, `STATUS` |
| **Micro Trend / Footer** | `Plus Jakarta Sans` / `Inter` | `11px` | `400`–`600` | `16.5px` (`1.5`) | `0.06px` | Original | `-12%`, `-15 min`, `© 2026 Green Land Capital · Support Console v3.4` |
| **Sidebar Overline** | `Inter` | `10px` | `400` | `15px` (`1.5`) | `2.32px` | `UPPER` | `WORKSPACE` |
| **Badge / Index** | `Inter` / `Plus Jakarta Sans` | `10px` | `400`–`500` | `15px` (`1.5`) | `0.12px` / `2.8px` | Original / `UPPER` | Nav count (`142`), `· 01` card index |
| **Telemetry Tag** | `Menlo` | `8.35px` (rec: `10px`) | `400` | `12.52px` (`1.5`) | `2.5px` | `UPPER` | `· LIVE · QUEUE`, `VIEW ALL` |

---

## 6. Layout System

### Frame & Viewport Dimensions (**Existing**)
- **Primary Desktop Frame**: `1440px` wide (Dashboard `1440×1661`, Tickets `1440×913`, Ticket Detailed `1440×1024`, Conversations `1440×1164`, Admin `1440×1128`).
- **Reports Desktop Frame**: `1280px` wide (`1280×1725` and `1280×1024`).

### Shell Architecture (**Existing**)
1. **Left Sidebar (`240px` fixed width, `913px`–`1024px` height)**:
   - White `#FFFFFF` fill, `1px` right border `#EAEEF3`.
   - Top-left corner radius `20px` (matching outer frame).
   - Logo (`120.5×58.2px`) at `(40, 24)`.
   - Primary nav group (`207px` wide, `16px` horizontal inset, `y=150`, `4px` vertical gap).
   - Bottom utility group (`207px` wide, `16px` horizontal inset, `y=762.5` — `Help` & `Settings` are `opacity: 0` hidden placeholders; `Sign out` is visible).
2. **Main Content Area (`1196px`–`1200px` wide on `1440px` frames)**:
   - **Top Header**: `76px` height (Dashboard, `padding: 16px 32px`, `border-bottom: 1px solid #EAEEF3`) or `90px` height (Tickets, translucent `#FFFFFF@0.4`) or `64px` height (Ticket Detailed / Create Custom Report) or Floating Pill (`67.6px` height, `r=9999` on Conversations; `74px` height on Reports).
   - **Content Padding**: `24px`–`32px` around workspace; `16px`–`24px` grid/stack gaps between cards.
3. **3-Column / Drawer Variants**:
   - **Conversations (`1772:38853`)**: `320px` Left Queue + `440px` Center Chat + `288px` Right Context (`gap: 24px`, `padding: 0 40px 24px`).
   - **Ticket Detailed (`1772:39611`)**: `240px` Sidebar + `815px` Center Thread + `384px` Right Intelligence Drawer.

### Spacing Scale (**Existing** — observed values)
- **Tight**: `4px` (nav item gap, label-to-input), `8px` (icon-to-label, chip gap), `12px` (sidebar item padding, pill padding, card internal gap).
- **Medium**: `16px` (header vertical padding, bento/section gap, list item padding), `20px` (pill horizontal padding), `24px` (card padding, modal padding, workspace gap).
- **Spacious**: `32px` (header horizontal padding, Bento module padding, modal body padding, thread canvas padding), `48px` (Create Manual Ticket section padding).

### Border Radius Scale (**Existing**)
| Radius | Usage |
| :--- | :--- |
| `4px` (`topLeft/topRight: 4, bottom: 0`) | Chart bar tops (`Tickets Solved`) |
| `6px` | Footer links, small tags |
| `10px` | Sidebar navigation buttons (`207×39.5`) |
| `12px` | Inner list items (`Reports`), modal outline buttons, Admin inputs (`Options`) |
| `14px` | Active/inactive tab buttons inside `Tickets` segmented bar |
| `16px` | `Tickets` segmented tab container |
| `20px` | Outer application frame (`1440×913`) |
| `24px` | `Tickets` table container, `Create Manual Ticket` / `Ticket Detailed` chat input & context cards, `Support Admin` inner cards |
| `28px` | Dashboard KPI & Chart cards (`391×306`) |
| `32px` | Bento modules (`Reports`, `Investors 360`), `Conversations` 3-pane cards, `Create Manual Ticket` sections, Modals |
| `9999px` (`full`) | Pill CTAs (`Create Manual Ticket`, `Create Custom Report`), search bars, status badges, avatars, floating headers/footers |

### Shadows & Elevation (**Existing**)
- **Subtle Card Shadow**: `0 1px 2px rgba(0, 0, 0, 0.05)` (`20×` occurrences)
- **Soft Floating Shadow**: `0 4px 6px -1px rgba(0, 0, 0, 0.10), 0 2px 4px -2px rgba(0, 0, 0, 0.10)`
- **Elevated Glass / Modal Shadow**: `0 20px 40px rgba(0, 0, 0, 0.04)` or `0 8px 32px -8px rgba(0, 0, 0, 0.08)` + `backdrop-filter: blur(32px)` (or `blur(12px)`)
- **Primary Button Focus/Ring Shadow (observed in chart/button highlights)**: `0 0 0 1.1px #FFFFFF, 0 0 0 2.2px #2780C4`

---

## 7. Component Library

### 7.1 Buttons (**Existing**)

#### Primary Pill CTA
- **Where used**: `Create Manual Ticket` (`197.6×47.5`), `Create Custom Report` (`231.2×40`), `Generate Report` (`191.2×50`), `Create Ticket` (`178×48`), `Send` (`Conversations` / `Ticket Detailed`), `Convert to Ticket` (`Conversations`).
- **Specs**:
  - Background: `#2780C4` (or `#00629E` in `Conversations` Send/Convert)
  - Text: `#FFFFFF`, `13px`–`16px`, `Plus Jakarta Sans`, weight `500`–`600`
  - Radius: `9999px` (or `30px` on `Create Ticket`)
  - Padding: `12px 24px` or `8px 24px` or `16px 32px`

#### Secondary / Outline Pill Button
- **Where used**: `Cancel` (`103.8×50`, `Create Custom Report`), `Return to Queue` (`168.4×38`, `Ticket Created`), `Go back to Tickets` (`214×52`), `Escalate` (`Conversations`), `resolve` (`ActionQueue` — semantic outline: `#D14B4B`, `#C99016`, `#2F8F5C`, `h=30.9px`, `r=full`, `8.35px` uppercase).
- **Specs**:
  - Background: `transparent` or `#FFFFFF`
  - Border: `1px solid #C3C6D7` (Cancel), `1px solid #2780C4` (Return to Queue), or semantic color (`0.83px`)
  - Radius: `9999px` or `12px` (`Return to Queue`)

#### Destructive Button
- **Where used**: `Logout` (`Support Admin`, `124×44`, `r=8`, fill `#F92222@0.08`, red text/icon), `Escalate to Finance Team` (`Ticket Detailed`, `#FFFFFF` card button with red text & `!` icon).

#### Icon / Utility Button
- **Where used**: Notification bell (`36×36`, `r=9999`), Phone / More (`Conversations`), Modal Close `×` (`30×30`, `r=9999`), `view all` dark-pill (`75.3×20.9`, `#FFFFFF@0.05`, border `#FFFFFF@0.2`).

### 7.2 Form Components (**Existing**)
- **Global Search Pill**: `r=9999`, `#FFFFFF`, `border: 1px solid #EAEEF3`, height `40px`–`49.5px`, left search icon (`16px`), optional `⌘K` kbd hint (`Dashboard` header).
- **Text Input (`Support Admin` / `Create Manual Ticket`)**: Height `40px` (`Support Admin`), `r=12` (`Support Admin`) or `r=9999` (search), fill `#FFFFFF`, `border: 1px solid #E1E5EF`, label `16px` Medium `#000000` above with `10px` gap.
- **Textarea (`Create Manual Ticket` — Detailed Description)**: `902×154` container, white surface, subtle border, placeholder `14px` `#76786F`.
- **Select Dropdown (`Acting Role`, `Date Range`, `Investor Tier`, `Ticket Origin`)**: `r=12` or `r=9999`, `#FFFFFF`, `1px` border, right-aligned chevron-down icon (`16px`).
- **Segmented Category Selector (`Create Manual Ticket`)**: 3-column horizontal cards (`Escrow`, `KYC / Compliance`, `Technical`), active card uses `#2780C4` fill + `#FFFFFF` icon/text; inactive uses `#FFFFFF` + `#C6C7BD` border.
- **Checkbox / Radio List (`Create Custom Report`)**: Full-width pill rows (`r=9999`, `border: 1px solid #C3C6D7`), checked state shows solid `#2780C4` circle with white check.
- **Toggle Switch (`Support Admin` — Notifications)**: Green (`#2F8F5C` / `#27AE60` family) pill switch (`on-button 1`).

### 7.3 Navigation Components (**Existing**)
- **Primary Sidebar**: `240px` wide, `Workspace` (`10px` uppercase `#8A9AAB`), 5 items (`Dashboard`, `Tickets` with `142` white pill badge, `Conversations`, `Investors`, `Reports`), `Sign out` at bottom. Active state: `#EAF3FB` fill, `#2780C4` text & icon, `r=10`, `h=39.5px`, `pad=10px 12px`.
- **Segmented Filter Tabs (`Tickets`)**: Glass container (`703.6×57.5`, `r=16`, `border: 1px solid #FFFFFF@0.5`), 4 tabs (`All Open (142)`, `Non-Technical / Ops (118)`, `Technical Escalations (24)`, `SLA Risk`). Active tab: `#2780C4` fill, `#FFFFFF` text, `r=14`, `h=43.5px`, `pad=12px 20px`.

### 7.4 Content Components (**Existing**)
- **KPI Stat Card (`Dashboard`)**: `391×306`, `r=28`, `#FFFFFF`, top row has `· 01` index + circular `#EAF3FB` icon badge (`36px`), metric label (`13px` `#5C7488`), hero value (`36px` Medium `#0F2A3F`), trend pill (`-12%`, `-15 min`, `+2.1%` in `#EAF3FB` `#2780C4`), 7-bar mini sparkline (`#2780C4` at `0.18`–`1.0` opacity), and bottom caption (`vs. last 7 days` / `now`).
- **Prioritized Action Queue (`Dashboard`)**: `1188×345.6`, `r=23.37`, `#FFFFFF`, `#EAEEF3` border. Dark `#0F2A3F` header (`61.8px` tall) with `· live · queue` (`Menlo`), `Prioritized Action Queue` (`Inter` Medium + Medium Italic `#6FB1E0`), live dot + `3 items · sorted by urgency` + `view all` pill. Body has 3 equal columns with semantic icon box, status badge (`URGENT`, `PENDING`, `HANDOFF`), title, `Investor` / `Action` key-value rows, and full-width `resolve →` outline pill button.
- **Data Table (`Tickets`, `Reports` Export Ledger, `Investors 360` Forensic Ledger)**: `#FFFFFF` card (`r=24` or `r=32`), uppercase `11px` Bold `#8A9AAB` header row with `1px` `#E8EDF2` bottom border, `13px`–`14px` body rows with `#TKT-XXXX` bold `#2780C4` IDs, two-line submitter cell (Name + Tier), origin icon + label, and semantic status pill.
- **Status Pills**: `r=9999`, `pad=4px 10px`–`12px`, `12px` SemiBold:
  - Urgent: `#FCEDED` bg / `#D14B4B` text
  - Pending/Review: `#FBF3DC` bg / `#F39C12` or `#C99016` text
  - Escalated/Info: `#EAF3FB` bg / `#2780C4` text
  - Verified/Success: `#E8F4EC` bg / `#2F8F5C` text
- **Modals**:
  - `Ticket Created` (`768×699.8`, `r=32`, `#FFFFFF@0.6`, `border: 1px solid #FFFFFF@0.8`, `blur(32px)`): Centered checkmark badge, 2×2 bento summary tiles, WhatsApp confirmation pill, `Return to Queue` footer dock.
  - `Create Custom Report` (`800×537`, `r=32`, `#FFFFFF` over `#000000@0.5` backdrop): `80px` header + 2-column `356px` body (`Select Data Points` / `Report Filters`) + `99px` footer (`Cancel` + `Generate Report`).

### 7.5 Component State Matrix (**Existing** vs **Not Implemented**)
| Component | Default | Hover | Focus | Active / Selected | Disabled | Loading | Error |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Sidebar Nav Item | Implemented | Not implemented | Not implemented | Implemented (`#EAF3FB`) | Not applicable | Not applicable | Not applicable |
| Segmented Filter Tab | Implemented | Not implemented | Not implemented | Implemented (`#2780C4`) | Not implemented | Not implemented | Not applicable |
| Primary / Outline Button | Implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not applicable |
| Text Input / Select / Textarea | Implemented | Not implemented | Not implemented | Not implemented | Not implemented | Not applicable | Not implemented |
| Toggle Switch (`Admin`) | Implemented (ON) | Not implemented | Not implemented | Implemented (ON) | Not implemented | Not applicable | Not applicable |
| Modal / Drawer | Implemented | Not applicable | Not applicable | Implemented (Open) | Not applicable | Not implemented | Not applicable |
| Data Table Row | Implemented | Not implemented | Not implemented | Not implemented | Not applicable | Not implemented | Not implemented |

---

## 8. Navigation Patterns

- **Primary Left Sidebar (**Existing**)**: Persistent `240px` sidebar across Dashboard, Tickets, Conversations, Investors, Reports, Ticket Detailed, and Create Manual Ticket. Hidden on `Support Admin` (replaced by `Go Back to Dashboard` pill).
- **Back Navigation Pill (**Existing**)**: `Go back to Tickets` (`214×52`, `r=60`, `#FFFFFF`) and `Go Back to Dashboard` (`244×52`, `r=60`, `#FFFFFF`) used on full-page sub-views (`Create Manual Ticket`, `Support Admin`).
- **In-Page Segmented Tabs (**Existing**)**: `Tickets` 4-tab filter bar; `Investors 360` 4-chip filter (`All Investors (3,420)`, `VIP / High-Yield`, `Pending KYC`, `Escrow Holds (28)`).
- **Breadcrumbs / Mobile Nav / Pagination**: **Not implemented** in Figma.

---

## 9. Forms & Validation

- **Field Grouping (**Existing**)**: Forms use white `r=24` or `r=32` section cards (`Section 1: Submitter Identity`, `Section 2: Issue Classification` in `Create Manual Ticket`; `Personal details` 3-column grid in `Support Admin`).
- **Labeling**: Labels sit `8px`–`10px` above inputs (`12px`–`16px` Medium).
- **Validation & Error Messages**: **Not implemented** in Figma. **Recommended**: Add inline `12px` `#D14B4B` error text below invalid fields and `1px solid #D14B4B` input border on error.

---

## 10. Icons & Assets

- **Icon System (**Existing**)**: Stroke-based outline icons (`strokeWeight: 1.17px`–`1.33px`, `strokeCap: ROUND`, `strokeJoin: ROUND`) at `16×16px` (sidebar/buttons), `18×18px` (header/modal), and `20×20px`–`24×24px` (back arrows, module headers). Matches `lucide-react` (`strokeWidth={1.5}` or `{1.75}`) installed in `package.json`.
- **Brand Logo (**Existing**)**: `green land capital (1) 2` (`120.5×58.2px` raster image in sidebar top-left).
- **Avatars (**Existing**)**: Circular (`r=9999`) or rounded-square (`r=12`–`16` in `Ticket Detailed` / `Investors 360`) photos (`32px`–`40px` in headers/lists, `160px` on `Support Admin`), plus monogram fallback (`NK` in `#EAEEF3` circle).
- **Banners (**Existing**)**: `Support Admin` uses a `1166×224` photographic farmland banner with `rgba(0,0,0,0.06)` overlay.

---

## 11. Motion & Interaction

- **Prototype Reactions (**Existing**)**: `get_reactions` on `Support Dashboard` (`1510:86281`) returned `[]` (no Figma prototype animations or transitions defined).
- **Reduced Motion**: **Not implemented** in `src/app/globals.css`.
- **Recommended**: Use `transition-colors duration-150 ease-out` for buttons/tabs/nav items, `transition-transform duration-200 ease-out` for modals/drawers, and respect `@media (prefers-reduced-motion: reduce)`.

---

## 12. Responsive Guidelines

- **Figma Coverage (**Existing**)**: Desktop-only (`1440px` on 12 frames, `1280px` on 2 Reports frames). **No mobile (`<768px`) or tablet (`768px–1023px`) frames exist.**
- **Recommended Breakpoint Matrix** (using Tailwind CSS v4 defaults):
  - `base` (`<768px`): Collapse `240px` sidebar into a slide-over drawer triggered from a mobile top bar; stack 3-column KPI & Action Queue grids to 1 column; convert 3-pane `Conversations` and `Ticket Detailed` into tabbed or stacked views; enable horizontal scroll on `Tickets` and `Export Ledger` tables.
  - `md` (`768px–1023px`): 2-column grids for KPI/Bento cards; collapsible sidebar.
  - `lg` / `xl` (`1024px+` / `1280px+`): Full `240px` persistent sidebar + multi-column Bento/3-pane layouts matching the `1440px` Figma designs.

---

## 13. Accessibility Guidelines

### Verified Implementations (**Existing**)
- High text contrast on primary ink `#0F2A3F` over `#FFFFFF` / `#F6F9FC` (`>12:1`, exceeds WCAG 2.2 AA `4.5:1`).
- Semantic status badges pair color with explicit text labels (`URGENT`, `PENDING`, `HANDOFF`, `VERIFIED`, `Pending Bank Contact`).

### Identified Accessibility Issues (**Existing**)
1. **Low-contrast micro-text**: `#8A9AAB` on `#FFFFFF` (`~2.7:1`) and `#A9C2D6` on `#0F2A3F` (`~6.5:1` OK, but `8.35px` font size in `ActionQueue` is below readable minimums).
2. **Primary Blue + White text**: `#2780C4` with `#FFFFFF` text is `~4.2:1` — slightly below `4.5:1` for normal-weight `13px`–`14px` text (passes `3:1` for large/bold text, fails normal text AA).
3. **Missing focus-visible rings & ARIA**: No focus states or keyboard navigation specs are defined in Figma.

### Recommended Improvements
- Darken muted text from `#8A9AAB` to `#5C7488` (`4.9:1` on white) for readable labels.
- Darken `#2780C4` to `#1E6BA8` (`5.4:1` with white) for normal-sized button text, or use `#00629E` (`6.4:1`).
- Enforce `min-height: 40px` (`44px` on touch) for interactive controls, `focus-visible:ring-2 focus-visible:ring-[#2780C4] focus-visible:ring-offset-2`, and proper `aria-label` on icon-only buttons.

---

## 14. Page & Screen Patterns

1. **Shell A — Standard App Shell (`Dashboard`, `Tickets`, `Conversations`, `Investors 360`, `Ticket Detailed`)**: Fixed `240px` left `#FFFFFF` sidebar + fluid main area (`1200px` at `1440px` viewport).
2. **Shell B — Full-Page Focused Flow (`Create Manual Ticket`, `Support Admin`)**: Centered `1000px`–`1244px` stacked white cards (`r=24`–`46`) with a floating `Go back to ...` pill at top-left.
3. **Shell C — Reports Bento Shell (`Reports`)**: `240px` sidebar + floating pill header (`Reports & Analytics Hub`) + 2×2 Bento Matrix + bottom Export Ledger table + floating pill footer.
4. **Shell D — Modal Overlay (`Ticket Created`, `Create Custom Report`)**: Centered `768px`–`800px` `r=32` modal over dimmed or blurred backdrop.

---

## 15. Design Consistency Audit

| Issue | Location | Existing Implementation | Suggested Standard | Priority |
| :--- | :--- | :--- | :--- | :--- |
| **Inconsistent Shell & Palette** | `Reports > Create Custom Report` (`1772:39815`) | Uses `#F1F3FF` sidebar, `#F9F9FF` header, `#C3C6D7` borders, "Financial Support Portal", "Customers", "Knowledge Base", "Log Out" | Standardize on Shell A (`#FFFFFF` sidebar, `#EAEEF3` border, "Investors", "Sign out") | **Critical** |
| **No Figma Styles or Variables** | Entire `Support Dashboard` page | `get_styles` = 0; `Theme-variables` = 0 variables; all hexes hardcoded | Define CSS variables in `src/app/globals.css` (`@theme inline`) as single source of truth | **High** |
| **Multiple Page Canvas Colors** | Across screens | `#F6F9FC`, `#F3F4F6`, `#F4F5F7`, `#F2F2F2`, `#F9F9FF` | Standardize on `#F6F9FC` (or `#F3F4F6`) for all workspace canvases | **High** |
| **Viewport Width Mismatch** | `Reports` (`1280px`) vs all others (`1440px`) | `1280×1725` / `1280×1024` vs `1440px` | Build fluid responsive containers (`max-w-[1440px]` / `w-full`) | **High** |
| **Duplicate Semantic Colors** | `Tickets` vs `Dashboard` vs `Admin` | 4 reds (`#D14B4B`, `#EF4444`, `#E74C3C`, `#F92222`), 2 ambers (`#C99016`, `#F39C12`), 2 greens (`#2F8F5C`, `#27AE60`), 2 blues (`#2780C4`, `#00629E`) | Consolidate to 1 token per semantic role | **Medium** |
| **Mixed Font Families** | Sidebar / Badges vs Content | `Inter` in sidebar/ActionQueue vs `Plus Jakarta Sans` in content vs `Menlo` in tags | Use `Plus Jakarta Sans` for all UI, `JetBrains Mono` / `Menlo` only for IDs/telemetry | **Medium** |
| **Sub-10px Text Sizes** | `ActionQueue` (`8.35px`), Heatmap (`6.05px`) | Tiny unreadable labels | Enforce `11px` minimum for UI labels (`10px` max for micro-badges) | **Medium** |
| **Missing Interactive & Responsive States** | All 15 frames | No hover, focus, disabled, loading, error, empty, or mobile states | Implement full state matrix and responsive breakpoints in React/Tailwind | **High** |
| **Duplicate Frames on Canvas** | `Dashboard` (3×), `Tickets` (4×), `Conversations` (2×) | Multiple variants placed side-by-side | Treat `1772:37155` as primary Dashboard; treat 4 `Tickets` frames as tab states of 1 route | **Low** |

---

## 16. Implementation Guidelines

1. **Wire Fonts First**: Replace `Geist` in `src/app/layout.tsx` with `Plus_Jakarta_Sans` (weights `400`, `500`, `600`, `700`) and `Inter` (optional, or unify on `Plus Jakarta Sans`) + `JetBrains_Mono` via `next/font/google`.
2. **Define Tokens in `src/app/globals.css`**: Add all colors, radii, and shadows from Section 3 into `@theme inline` so Tailwind utilities (`bg-primary`, `rounded-card`, etc.) stay consistent.
3. **Build Shared Primitives in `src/components/ui/`**: `Button`, `Badge`, `Card`, `Input`, `Select`, `Modal`, `Table`, `Avatar`, `Tabs`.
4. **Build Shared Layout in `src/components/layout/`**: `Sidebar` (`240px`), `Header`, `PageShell`.

---

## 17. New Screen Creation Guidelines

1. **Choose a Shell** from Section 14 (`Shell A` for standard workspace routes, `Shell B` for focused forms/settings).
2. **Use Exact Tokens**: Never hardcode arbitrary hexes outside Section 4.
3. **Cover All States**: Every data-driven screen must implement **Default**, **Loading** (skeleton), **Empty**, and **Error** states, plus **Hover** and **Focus-Visible** on all interactive elements.
4. **Verify Responsiveness**: Test at `375px` (mobile), `768px` (tablet), and `1440px` (desktop).

---

## 18. AI Development Rules — Mandatory for All New Screens

1. **Read `Design.md` first** before creating or modifying any UI file.
2. **Inspect existing components** in `src/components/` before creating new ones; never duplicate a shared component.
3. **Reuse established colors, typography, spacing, and radii** from Sections 3–6.
4. **Prefer existing shared components** (`Button`, `Badge`, `Card`, `Sidebar`, `Table`, `Modal`).
5. **Preserve the calm institutional fintech identity** (`#F6F9FC` canvas, `#FFFFFF` cards, `#2780C4` primary accent, `Plus Jakarta Sans`).
6. **Follow documented responsive patterns** (collapsible sidebar `<768px`, stacked grids on mobile, fluid `1440px` max-width on desktop).
7. **Implement all applicable component states** (hover, focus-visible, active, disabled, loading, error, empty).
8. **Use `lucide-react` icons** with `strokeWidth={1.5}` at `16px`–`20px` matching the Figma stroke style.
9. **Match subtle, fast motion** (`150ms–200ms ease-out`) and respect `prefers-reduced-motion`.
10. **Enforce WCAG 2.2 AA accessibility**: visible `focus-visible` rings, semantic HTML (`<nav>`, `<main>`, `<button>`, `<table>`), `aria-label` on icon buttons, and `>=4.5:1` text contrast.
11. **Avoid arbitrary styling values** (no random `rounded-[19px]` or one-off hex colors).
12. **Never introduce new fonts or brand colors** without explicit approval.
13. **Check all relevant viewport sizes** (`375px`, `768px`, `1280px`, `1440px`) before finishing.
14. **Verify the final UI** against this `Design.md` checklist so every new screen looks like it was built by the same team.

---

## 19. Reference Appendix

### Local Codebase Source Paths (**Existing**)
- `package.json` — Dependencies (`next@16.5.1`, `react@19.3.1`, `tailwindcss@4.3.3`, `lucide-react@^1.91.0`)
- `src/app/globals.css` — Tailwind v4 `@theme inline` configuration
- `src/app/layout.tsx` — Root font & HTML shell
- `next.config.ts` — Next.js Turbopack configuration
- `tsconfig.json` — TypeScript configuration (`@/*` -> `./src/*`)

### Figma Source References (`GLC Re-Design` -> `Support Dashboard` `1510:86281`) (**Existing**)
- Primary Dashboard: `1772:37155` (variants: `1772:40074`, `1825:77225`)
- Tickets Console: `1772:37800` (All Open), `1772:38017` (Non-Tech), `1772:38234` (Tech Esc), `1772:38440` (SLA Risk)
- Ticket Detailed: `1772:39611`
- Create Manual Ticket: `1772:38703` | Ticket Created Modal: `1772:38637`
- Conversations Inbox: `1772:38853` | Investors 360: `1772:39099`
- Reports Hub: `1772:39363` | Create Custom Report Modal: `1772:39815`
- Support Admin: `1772:40006`
