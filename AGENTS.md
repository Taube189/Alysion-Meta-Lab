# ALYSION META LAB – project instructions

## Product principles
- Optimize for iPhone first, with responsive desktop layouts. Use Apple Human Interface Guidelines as inspiration: https://developer.apple.com/design/human-interface-guidelines/.
- The user's target is an English interface, with optional German versions of strategy and match plans. Keep original card effects and rulings untranslated. New dashboard, library and preparation screens use English; migrate older German UI carefully without renaming stored evidence values or user-authored text. Keep dark navy with turquoise accents, persistent bottom navigation, visible focus and comfortable touch controls (target 44 CSS px where feasible).
- Separate the deck, card catalog, analysis, and import/export. Never append the entire catalog to a deck view.
- Separate Digi-Egg Deck (0–5) and Main Deck (50); group main cards by level and card type. Show unknown types separately rather than guessing. Maintain visible counts and basic validation.
- Prefer real Alysion card images and clearly identify TCG fallback images. Keep image failures readable. Do not silently substitute unrelated cards.
- Arbitrary sets must be selectable, not just cumulative release presets. Maintain independent filtering by set, name/ID, color, type, level, and rarity.

## Data and analytical integrity
- Never fabricate win rates, matchup data, card effects, deck codes, or legalities. Label tournament data, external simulations, local draw simulations, and forecasts separately. Preserve provenance, sample size, format, and date when available.
- Distinguish the digital booster set from the printed TCG card number. Incomplete card metadata must be marked unknown. Full match simulation requires an implemented and validated rules engine.
- Use published ingame codes only when confirmed; do not generate fake server IDs. Preserve text/JSON and compatible builder-link imports/exports.
- Review data-source permissions and avoid exposing credentials or account information. Keep hosting and client-side computation free where feasible.

## Implementation and verification
- Maintain the existing localStorage key `alysion-lab-v1` and backward compatibility. Do not delete saved decks during upgrades. Back up before changing persistent data schemas.
- Personal plans and match logs are separate from public tournament evidence. Preserve exact deck/pool/format snapshots and immutable plan revisions. Never reinterpret BO3 games as match results. Archive personal items reversibly and persist validated changes before reporting success.
- Keep the GitHub Pages app self-contained in root `index.html` until additional assets are deliberately deployed. Avoid referencing missing files.
- Test JavaScript syntax, mobile viewport layout, navigation, deck separation, filters, counts, add/remove limits, imports, exports, persistence and existing simulations before release. Label tests using mocked storage or blocked network explicitly; test Safari and real external images separately when possible.
- Do not claim a GitHub deployment succeeded without confirmation. Use the existing repository, not a new repository, for updates.

## Tournament and simulation intelligence
- Preserve full field counts, missing archetypes, ties, sample sizes and source records. Calculate conversion using actual archetype entrants, never top decks alone.
- Attach win rates to exact decklist fingerprints and separate actual results, reported records, external simulations, local draw simulations and weighted probability models.
- Use published tournament distributions as opponent weights only where archetype mapping is documented; report coverage and exclude unresolved or unavailable matchups. Never extrapolate to another set pool. Card-effect explanations are hypotheses unless supported by match evidence.

## Dynamic formats and source refresh (v0.6)
- Use `sets.json` as the expandable source-attributed directory, with embedded fallback; no six-set ceiling. Current selects all verified released sets; next two unreleased sets with data appear as cumulative presets. Future exposes later documented sets, not invented placeholders. Keep individual selection collapsed by default.
- Preserve user-selected custom pools; current preset follows newly released sets. Do not equate paper-card IDs with digital pack assignments.
- BO1 default; BO3 and comparison views keep records separate. Mixed or unknown formats remain explicitly separate. Distinguish games from matches, never infer BO3 win rates from BO1 without an explicit model. Never rank unverified results as confirmed BO3 data.
- Archive data by pool, format, unit, source, and as-of date when available. Do not rewrite a historical dataset as a current one.
- `update-sets.py` and the optional Pages workflow are a provisional source-check adapter. Confirm site terms and robots access before activation. Accept only explicit released product labels and documented client card-pool assignments; retain existing records on parsing/network failure. Live integration still needs validation. No full automatic card, event, or restriction ingestion yet.

## Card reference and covers (v0.9)
- The root card snapshot now uses schema 2 with source-scoped coverage. Keep all released reference IDs, distinguish unreleased rows from the current pool, and retain newer user data. Never present reference completeness as independent live-client verification.
- Use exact published image paths; label paper-thumbnail fallbacks, retain readable failures, and do not silently guess URLs. Card text and art are not covered by the deck-list CC BY license.
- Covers may use only Digimon actually in the deck. Preserve manual bossId choices and unchanged quantity fingerprints/history. Automatic identity is a suggestion, not strategic evidence.
- Refresh the catalog through scripts/refresh-catalog.mjs. Do not replace schema 2 with the legacy rotating schema-1 snapshot. Review disappearance of released cards before replacement.
