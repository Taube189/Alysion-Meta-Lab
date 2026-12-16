# Personal plans and match journal

Open **Home → Match plans** or **Home → Match journal**. This workspace is stored in the same browser backup as personal decks. No journal content is uploaded to Card Nexus, GitHub or another user.

## Plans

A plan captures the active deck's exact quantities, selected digital sets, starter status, opponent archetype and BO1/BO3 format. Write independent English and German versions. The language selector displays the version you saved; it does not call an automatic translation service. Card effects and original ruling references remain unchanged. References accept HTTPS links.

The assessment fields Idea, Testing and Retained are personal annotations, not automatically verified recommendations. **Revise plan** saves a new revision and archives the original. Matches already linked to the earlier revision keep that link and its exact original text. Archived plans can be restored.

## Played matches

Save one explicitly observed win, loss or draw per match. A BO3 entry is a match result, not a component game. Imports require `unit: "match"` and `evidence: "self-reported"`; game units and public/official evidence labels are rejected rather than promoted into personal match results.

Each entry freezes the deck quantities and fingerprint, format, exact digital pool, starter setting, date, opponent, opening position, context and notes. Local card metadata can be incomplete, so the journal does not assert official legality or a complete deck structure check. The plan picker permits only a plan matching the exact list, opponent, format and pool.

The results screen filters the selected pool/starter setting and either BO1 or BO3. It shows the exact active list by default; all versions can be viewed but remain grouped separately by fingerprint, opponent and play context. Win share is wins divided by all matches, including draws. Unknown opponents remain labeled unknown. These self-selected observations do not estimate a global ranked metagame or establish causal strategic improvements.

Archive removes an entry from active statistics without deleting it. **Show archived items → Restore** restores it. Public tournament archives and result rankings do not consume personal journal records.

## Preservation, import and export

Before adding the journal fields to an existing workspace, the app retains the exact original payload at `alysion-lab-v1-before-practice-v1`. The Preparation screen can export that pre-upgrade backup. Invalid or incompatible stored data keeps the original storage protected.

Every journal mutation validates the whole candidate journal, backs up the current primary payload and persists the new payload before replacing the in-memory state. A backup or quota failure rejects the change. The existing `alysion-lab-v1` storage key and saved decks remain intact.

The dedicated JSON export contains `{schema: 1, game: "alysion", matches: [...], plans: [...]}`. Import validates all identities, dates, source links, exact fingerprints and plan links before changing state. Reimporting an identical item is safe. A conflicting existing ID rejects the entire import; it does not silently rewrite observed history. Full workspace backup/restore also includes these records.

There are no accounts or cross-device synchronization in this increment. Transfer your exported backup explicitly when changing browsers or devices.
