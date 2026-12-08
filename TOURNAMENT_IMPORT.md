# Tournament archives

Open **Turniere → Turnierdaten importieren / sichern**. Paste JSON with `schema: 1` and an `events` array. Use real published data and an HTTPS source. No sample tournament results ship with the application; synthetic events live only in test fixtures.

## Event fields

| Field | Meaning |
| --- | --- |
| `id`, `name` | Stable slug (lowercase letters/digits/hyphens, max. 100 characters), display name. |
| `game` | `alysion` for digital, `tcg` for physical. Never silently substitute physical cards or results. |
| `region` | Published region, e.g. `JP`, or `Unbekannt` when not documented. A time zone alone is not evidence of participant region. |
| `date`, `asOf` | `YYYY-MM-DD`: organizer's event date and source snapshot date. Future results and snapshots before the event date are rejected. |
| `format`, `unit` | `BO1`, `BO3`, `mixed`, `unknown`; separately `match`, `game`, `unknown`. A BO3 match is one match, not three inferred games. |
| `pool` | Digital: comma-separated positive set IDs, normalized numerically. Physical: original pool label. |
| `starters` | Required boolean for digital events, matched exactly against the selected digital pool. Physical archives retain their own pool. |
| `source` | HTTPS URL of the published event data. Imports are labeled as importer-supplied evidence. |
| `totalEntrants`, `fieldComplete` | Published total, plus an explicit boolean stating whether every player is represented. Missing archetypes remain null even in a complete player field. |
| `cutStatus` | `confirmed`, `none`, or `unknown`. Standings do not establish playoff membership. |
| `cutSize`, `cutComplete` | Confirmed cut size, and a boolean stating whether every qualifier is included. `cutComplete` must be false for `none`/`unknown`. |
| `players`, `pairings` | Arrays described below. An empty pairing list is valid; it produces no matchup rates. |

## Players and pairings

Each player has `id`, `name`, `archetype` (string or null), `rank` (positive integer or null), and `qualified` (explicit true/false/null). `qualified` must be null without a confirmed cut. Optional standings require all three nonnegative integers `wins`, `losses`, `draws` together. They are reported separately from pairings and may include other organizer awards.

Each pairing has `phase` (`swiss`/`playoff`), positive `round`, player IDs `p1`/`p2`, and `result`:

- `p1` / `p2`: winner of the explicitly recorded unit.
- `draw`: one draw for each side.
- `double-loss`: one loss for each side; no winner.
- `bye`: `p2` must be null. Excluded from opponent matchup rates.
- `unplayed`: both players must exist. Excluded from played-match statistics.

For `unit: game`, use positive `gameNumber` to distinguish individual games in the same round (default 1). Do not import both a BO3 match result and its individual games as one dataset. An optional pairing `source` must also use HTTPS. Duplicate player appearances in the same phase/round/game, unknown players and self-pairings are rejected.

## Calculations and boundaries

- Cut conversion is qualifiers / archetype entrants. It requires the complete field, every archetype, an explicit confirmed cut and complete true/false qualifier flags. Otherwise it stays unavailable.
- `rank <= 8` is only a placement count, including all tied ranks. It is never called a playoff cut.
- With missing players or archetypes, field shares are shown as lower bounds of the known assignments.
- Observed matchups come only from played pairings with known archetypes and unit. Phases stay separate; mirrors are counted once without a directional win rate. Draws remain in the denominator of the displayed win share.
- Selecting a matchup archetype places it on side A and reorients wins/losses accordingly. This does not create predictions or rates for an exact decklist.
- BO1 and BO3 archives remain separate. Mixed/unknown formats are displayed in their own section. Historical physical archives are separate from the digital pool and do not enter its probability model.

## Persistence and updates

Imports validate the whole batch before saving and back up the primary workspace. Older `asOf` snapshots cannot overwrite newer ones. Changing game, date, format, unit, source or pool requires a new ID, preserving the historical cohort. Maximum: 100 imported events per local workspace.

The built-in LDCC snapshot remains protected. An unchanged exported copy can be reimported as a no-op; an altered copy needs a different ID. Exporting an event includes its original data and derived analysis, while exporting the imported archive includes only user-imported events.

The first upgrade from a workspace without tournaments backs up its exact payload at `alysion-lab-v1-before-tournaments-v1`, available in the Data Center. Saved decks and the primary workspace key remain unchanged.

## Included source snapshot

[Card Nexus: LDCC Shardbreaker #1](https://cardnexus.app/digimon/tournaments/ldcc-shardbreaker-1), checked 2026-12-08: 23 player records and 44 published BO1 Swiss pairings. Published win/loss totals reconcile for every player. Four pairings contain the unassigned archetype; two of the other pairings are mirrors. The application preserves the existing canonical labels `Rubeusdramon` and `Yukinamon` for source labels `Red Rubeusdramon` and `Blue Yukinamon`. Region and playoff-cut membership are not inferred. No actual historical Japanese event has been added in this increment.
