# Plinko Lab - Provably Fair Game

A full-stack implementation of a Plinko game with commit-reveal protocol for provable fairness. Built with Next.js, TypeScript, Prisma ORM, and PostgreSQL.

## Features

- ✅ **Provably Fair Protocol**: Commit-reveal with client contribution (SHA256-based)
- ✅ **Deterministic Engine**: xorshift32 PRNG with stable hash replay
- ✅ **Interactive UI**: Animated ball drop with peg collisions
- ✅ **Sound Effects**: Peg tick sounds and celebratory win sounds with mute toggle (M key)
- ✅ **Keyboard Controls**: Arrow keys for column selection, Space/Enter to drop, M to mute, G for debug grid
- ✅ **Accessibility**: Respects `prefers-reduced-motion` for faster, simpler animations
- ✅ **Easter Eggs**: 
  - 🐛 **Debug Grid** (Press G): Shows peg bias values and grid overlay
  - 🌟 **Golden Ball**: Land on center bin (6) three times in a row to unlock golden ball with special effects
- ✅ **Public Verifier**: Verify fairness of any round independently
- ✅ **Database Logging**: All rounds persisted with Prisma + PostgreSQL
- ✅ **Full TypeScript**: Type-safe throughout
- ✅ **Unit Tests**: Comprehensive test suite with reference test vectors

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL + Prisma ORM v7
- **Cryptography**: SHA256 (crypto-js), xorshift32 PRNG
- **UI**: Tailwind CSS, Radix UI components
- **Testing**: Jest + ts-jest
- **Canvas**: HTML5 Canvas for game rendering

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 12+ (local or remote)

### Installation

1. **Clone and install**:
   ```bash
   git clone <your-repo-url>
   cd plinko-game
   npm install
   ```

2. **Setup environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your PostgreSQL connection string
   ```

   Example `.env`:
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/plinko?schema=public"
   NEXT_PUBLIC_GAME_NAME="Plinko Lab"
   ```

3. **Setup database**:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

4. **Run development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000)

5. **Run tests**:
   ```bash
   npm test
   ```

## Architecture

### Database Schema

```typescript
model Round {
  id                String   @id @default(cuid())
  createdAt         DateTime @default(now())
  status            String   // CREATED | STARTED | REVEALED

  // Fairness
  nonce             String
  commitHex         String   // SHA256(serverSeed:nonce)
  serverSeed        String?
  clientSeed        String
  combinedSeed      String   // SHA256(serverSeed:clientSeed:nonce)
  pegMapHash        String

  // Game
  rows              Int      @default(12)
  dropColumn        Int      // 0..12
  binIndex          Int      // 0..12
  payoutMultiplier  Float
  betCents          Int
  pathJson          Json     // Decisions and outcome
  revealedAt        DateTime?
}
```

### API Endpoints

| Method | Endpoint                | Purpose |
|--------|-------------------------|---------|
| POST   | `/api/rounds/commit`    | Create round (returns commitHex) |
| POST   | `/api/rounds/:id/start` | Start game (compute path) |
| POST   | `/api/rounds/:id/reveal`| Reveal serverSeed |
| GET    | `/api/rounds/:id`       | Fetch round details |
| GET    | `/api/verify`           | Public verifier endpoint |
| GET    | `/api/rounds`           | Recent rounds list |

### Game Flow

1. **Commit Phase** (`POST /api/rounds/commit`):
   - Server generates random `serverSeed` and `nonce`
   - Computes `commitHex = SHA256(serverSeed:nonce)`
   - Returns commitHex to client (serverSeed stays hidden)

2. **Start Phase** (`POST /api/rounds/:id/start`):
   - Client provides `clientSeed`
   - Server computes `combinedSeed = SHA256(serverSeed:clientSeed:nonce)`
   - Initializes xorshift32 PRNG from first 4 bytes of combinedSeed
   - Generates peg map (deterministic, seeded)
   - Calculates path and final `binIndex`
   - Returns game state (no serverSeed yet)

3. **Reveal Phase** (`POST /api/rounds/:id/reveal`):
   - Server transitions to REVEALED status
   - Client receives `serverSeed` and can verify independently

4. **Verification** (`GET /api/verify`):
   - Public endpoint: accepts serverSeed, clientSeed, nonce, dropColumn
   - Recomputes entire game independently
   - Can verify against stored data if roundId provided

## Fairness Specification

### Commit-Reveal Protocol

```
commitHex = SHA256(serverSeed : nonce)
combinedSeed = SHA256(serverSeed : clientSeed : nonce)
```

**Why it's fair**:
1. Server commits to `serverSeed` before client sees it
2. Client chooses arbitrary `clientSeed` (can't be predicted by server)
3. Combined result depends on both parties' inputs
4. Server can't change `serverSeed` without invalidating `commitHex`

### Deterministic Engine

**PRNG**: xorshift32 seeded from first 4 bytes of combinedSeed (big-endian)

**Peg Map**: Generated deterministically per round
- Row r has r+1 pegs
- Each peg's leftBias ∈ [0.4, 0.6]
- Formula: `leftBias = 0.5 + (rand() - 0.5) * 0.2`
- Rounded to 6 decimals for stable hashing

**Path Calculation**:
- 12 rows, each row is a Left/Right decision
- At row r, decide based on peg at index min(pos, r)
- If rand() < leftBias, go Left; else go Right (pos += 1)
- Final binIndex = number of Right moves ∈ [0, 12]

**Drop Column Bias**:
- `adj = (dropColumn - 6) * 0.01`
- Applied to each peg's leftBias: `clamp(leftBias + adj, 0, 1)`

## Test Vectors

Reference test vector from assignment:

```
serverSeed = "b2a5f3f32a4d9c6ee7a8c1d33456677890abcdeffedcba0987654321ffeeddcc"
nonce = "42"
clientSeed = "candidate-hello"
dropColumn = 6

Expected:
commitHex = "bb9acdc67f3f18f3345236a01f0e5072596657a9005c7d8a22cff061451a6b34"
combinedSeed = "e1dddf77de27d395ea2be2ed49aa2a59bd6bf12ee8d350c16c008abd406c07e0"
binIndex = 6
```

Run tests to verify:
```bash
npm test
```

## Verifier Page

Visit `/verify` to verify any round:
1. Enter serverSeed, clientSeed, nonce, dropColumn
2. Optionally provide roundId to compare against stored data
3. See computed values vs. stored values
4. Verify match indicator

Or load the test vector automatically via the "Load Test Vector" button.

## Project Structure

```
plinko-game/
├── src/
│   ├── app/
│   │   ├── layout.tsx            # Root layout
│   │   ├── page.tsx              # Game page
│   │   ├── verify/
│   │   │   └── page.tsx          # Verifier page
│   │   ├── api/
│   │   │   ├── rounds/
│   │   │   │   ├── commit/route.ts
│   │   │   │   ├── [id]/
│   │   │   │   │   ├── start/route.ts
│   │   │   │   │   ├── reveal/route.ts
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   └── verify/route.ts
│   │   └── globals.css           # Tailwind styles
│   └── components/
│       ├── plinko-board.tsx       # Canvas game rendering
│       ├── game-controls.tsx      # Game input controls
│       └── payout-table.tsx       # Payout display
├── lib/
│   ├── game-engine.ts            # Core game logic
│   ├── db.ts                     # Prisma singleton
│   └── __tests__/
│       └── game-engine.test.ts    # Unit tests
├── prisma/
│   └── schema.prisma             # Database schema
├── .env                          # Environment variables (git-ignored)
├── .env.example                  # Example env file
├── package.json
├── tsconfig.json
├── jest.config.js
├── next.config.mjs
└── README.md
```

## Environment Variables

Create `.env` from `.env.example` and fill in:

```env
# PostgreSQL connection string
DATABASE_URL="postgresql://[user[:password]@][netloc][:port][/dbname][?param1=value1&...]"

# Game configuration (optional)
NEXT_PUBLIC_GAME_NAME="Plinko Lab"
```

**DATABASE_URL examples**:
- Local: `postgresql://postgres:password@localhost:5432/plinko?schema=public`
- Remote (Vercel Postgres): `postgresql://...?schema=public`
- Remote (Heroku): `postgresql://...?schema=public`

## Running Scripts

```bash
# Development
npm run dev                  # Start dev server

# Production
npm run build               # Build for production
npm start                   # Start production server

# Database
npm run prisma:generate     # Generate Prisma client
npm run prisma:migrate      # Run migrations
npm run prisma:studio       # Open Prisma Studio (UI)

# Testing
npm test                    # Run tests once
npm run test:watch          # Watch mode

# Linting
npm run lint                # ESLint check
```

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Connect repo to Vercel
3. Add `DATABASE_URL` environment variable
4. Deploy!

### Other Platforms (Render, Fly.io, etc.)

1. Set `DATABASE_URL` environment variable
2. Run `npm run prisma:migrate` on first deploy
3. Deploy app

## Known Limitations & Future Work

### Current Implementation Status
- ✅ Complete commit-reveal protocol with provable fairness
- ✅ Sound effects with mute toggle
- ✅ Keyboard controls (arrows, space, M, G)
- ✅ Accessibility: Reduced motion support
- ✅ Easter eggs: Debug Grid & Golden Ball
- ⚠️  Single-player only (no accounts/wallets)
- ⚠️  Ball animation is visual approximation (deterministic path is authoritative)
- ⚠️  No real monetary value

### Future Enhancements (stretch features)
- [ ] Additional easter eggs: TILT mode, Secret themes
- [ ] Responsive design improvements (mobile layout optimizations)
- [ ] Session persistence (localStorage or IndexedDB for offline replay)
- [ ] CSV export of round history
- [ ] Real fixed-timestep physics (Matter.js integration)
- [ ] Admin dashboard for round analytics
- [ ] Multi-player support with user accounts

## AI Usageand GitHub Copilot for:
- Initial project scaffolding and file structure
- React component generation (game board, controls, verifier UI)
- API route boilerplate and request/response handling
- Database schema and Prisma setup
- Test template generation
- Documentation structure

Manual work focused on:
- Implementing the complete deterministic engine logic (PRNG, hashing, peg map, path calculation)
- Verifying correctness against test vectors
- Integration and end-to-end testing
- API logic and security validations
- UI polish and game experience tuning
- Sound effects implementation using Web Audio API
- Easter eggs implementation (Debug Grid, Golden Ball)
- Accessibility features (keyboard controls, reduced motion)
- Comprehensive documentation

The fairness protocol implementation, cryptographic operations, and deterministic game engine are original implementations that were carefully validated.

## Time Log

Approximate time spent on each component:

- **Backend & Game Engine** (~6 hours)
  - Prisma schema setup and database configuration: 1h
  - Core game engine (PRNG, hashing, peg map): 2h
  - API routes (commit, start, reveal, verify): 1.5h
  - Unit tests and test vector validation: 1.5h

- **Frontend & UI** (~5 hours)
  - Initial React components and layout: 1.5h
  - Canvas-based Plinko board animation: 2h
  - Game controls and payout table: 1h
  - Verifier page UI: 0.5h

- **Polish & Features** (~3 hours)
  - Sound effects (Web Audio API): 1h
  - Keyboard controls and accessibility: 0.5h
  - Easter eggs (Debug Grid, Golden Ball): 1h
  - Reduced motion support: 0.5h

- **Documentation** (~1.5 hours)
  - README with architecture and setup: 1h
  - Code comments and inline documentation: 0.5h

**Total Time: ~15.5 hours**

The fairness protocol implementation, cryptographic operations, and deterministic game engine are original implementations that were carefully validated.

## License

MIT

## Support

For issues or questions:
1. Check the README and test vectors
2. Run tests: `npm test`
3. Use Prisma Studio: `npm run prisma:studio`
4. Check database connection in `.env`

---

**Built as a Daphnis Labs take-home assignment. Provably fair. Deterministically verifiable.**
