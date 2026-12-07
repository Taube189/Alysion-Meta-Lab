# ALYSION META LAB – project instructions

## Product principles
- Optimize for iPhone first, with responsive desktop layouts. Use Apple Human Interface Guidelines as inspiration: https://developer.apple.com/design/human-interface-guidelines/.
- Keep the interface German, concise, dark navy with turquoise accents, and avoid unnecessary complexity. Use persistent bottom navigation, clear hierarchy, visible focus, and comfortable touch controls (target 44 CSS px where feasible).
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
- Keep the GitHub Pages app self-contained in root `index.html` until additional assets are deliberately deployed. Avoid referencing missing files.
- Test JavaScript syntax, mobile viewport layout, navigation, deck separation, filters, counts, add/remove limits, imports, exports, persistence and existing simulations before release. Label tests using mocked storage or blocked network explicitly; test Safari and real external images separately when possible.
- Do not claim a GitHub deployment succeeded without confirmation. Use the existing repository, not a new repository, for updates.

## Tournament and simulation intelligence
- Preserve full field counts, missing archetypes, ties, sample sizes and source records. Calculate conversion using actual archetype entrants, never top decks alone.
- Attach win rates to exact decklist fingerprints and separate actual results, reported records, external simulations, local draw simulations and weighted probability models.
- Use published tournament distributions as opponent weights only where archetype mapping is documented; report coverage and exclude unresolved or unavailable matchups. Never extrapolate to another set pool. Card-effect explanations are hypotheses unless supported by match evidence.
