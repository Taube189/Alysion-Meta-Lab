# Published deck library

Start on **Home → Published decks**. The app loads `deck-library.json`, a reviewed snapshot from the documented free [Card Nexus deck API](https://cardnexus.app/developers). **Refresh public source** requests the same endpoint directly. Failed or older dated responses retain the current library. Browser access depends on the provider's CORS and network availability; the committed snapshot works on the app's own origin.

The December 16, 2026 snapshot contains 613 source lists, of which 577 pass this app's structural completeness checks. Counts describe the source archive, not tournament representation, popularity, win rates or a complete card database.

## Evidence and validation

Player-published, tournament, official/starter, suggested and observed/partial lists remain separate. Search names, authors, card names, normalized IDs and published codes. Filter by provider-verified rank, list evidence, explicitly published BO1/BO3 format and local card-pool compatibility. Pagination limits rendered results to 20 lists.

The adapter checks the digital game identity, CC BY 4.0 license and attribution, HTTPS sources, dates, duplicate aliases, quantities and stated totals. It normalizes IDs such as `BD01-01` to `BD1-001`. A usable source copy requires exactly 50 main cards, zero to five Digi-Eggs, no quantities over four, known source card groups, matching provider totals and no partial/estimated/unconfirmed evidence flag. This is a structural check, not a complete restriction or legality check.

Rank labels alone do not count as certification. The interface names the provider's verified rank flags and keeps review/unconfirmed flags separate. A rank or list count is never converted into a result statistic. Missing source format, result unit and pool stay unknown; dates or physical card numbers do not establish a digital pool. Local pool filters describe only the currently available local metadata.

No card effects, levels or set memberships are imported from deck-list card groups. Missing metadata can therefore prevent draw tests after a source list is opened. Use verified digital card lookups or imports to resolve those gaps.

## Import, compare and preserve

**Open copy** backs up the active browser workspace and opens an independent editable list; saved decks and source lists remain unchanged. The copy retains its source, original publication, author, source date, evidence, format and exact fingerprint. Source library data remains in memory and is not added to browser workspace backups.

The existing deck-code import can resolve an exact code from the loaded library when its documented origin and date are available. Conflicting lists for the same code require choosing an explicit source list. This does not generate codes or verify them against a game server.

Choose **A** and **B** to compare exact card quantities and copy overlap, including Digi-Eggs. Export retains both source lists, provenance and signed quantity differences. It makes no claim about causation, competitive improvement or expected game win rates.

## Source refresh and attribution

Run `node scripts/refresh-decks.mjs`. It makes two bounded requests: robots policy and the deck endpoint. It rejects unexpected structure, licensing, future dates or a source older than the existing dated snapshot before replacing the output. A SHA-256 source report is written under ignored `reports/`. Tests validate the entire committed snapshot as well as controlled failure and boundary fixtures.

The existing refresh workflow also runs this adapter and proposes both data files in one PR. Scheduled execution begins only after the workflow is on the default branch. PR creation requires repository Actions permissions and settings; no paid API, key or new service is needed.

**Data from [Card Nexus](https://cardnexus.app/digimon/decks), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).** Adaptations: ID normalization, structural validation, filtering and exact list comparisons. Original authors and publications remain linked. The license covers Card Nexus's own lists and data, not Bandai card art or effects. The library contains neither card images nor effect text.

## Visual source preview (v0.9.1)

**View list & sources** now uses the same card grid as the deckbuilder: separate Digi-Egg and Main Deck sections, Digimon grouped by known level, Tamers, Options and explicit unknown/conflicting metadata. Each tile shows the source quantity and opens original card details with mouse, touch or keyboard. The source preview and its detail dialog have no add/remove controls; **Open editable copy** remains the explicit editing action. Display-only source groups never update the catalog, personal deck, saved lists or source archive.
