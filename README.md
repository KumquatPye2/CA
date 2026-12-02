# Cellular Lab

A modern, browser-based rebuild of the original ASP.NET cellular automaton application. Explore all 256 elementary rules, edit neighborhood outputs and the initial row, and inspect how patterns evolve.

[Open the live app](https://kumquatpye2.github.io/CA/) · [GitHub repository](https://github.com/KumquatPye2/CA)

No runtime dependencies, backend, account, database, or API keys are needed. Computation, imports, and exports stay on your device.

## Run locally

Requires Node.js 22 or newer. There are no packages to download.

```sh
npm ci --ignore-scripts
npm run dev
```

Open <http://127.0.0.1:4176>. For a production preview:

```sh
npm run build
npm start
```

The preview server binds to loopback by default. Set `HOST` and `PORT` through the environment if needed. Use an HTTPS static host for production.

## Explore an experiment

- Choose a rule (0–255), width (3–512 cells), displayed generations (1–2,000), initial pattern, and boundary behavior, then generate.
- Generation 0 is the initial row. The generation count includes that row; 250 rows means generations 0–249.
- Each cell's left neighbor, its current state, and its right neighbor select an output bit. Neighborhoods 111 through 000 correspond to rule bits 7 through 0. All cells update synchronously.
- Use the timeline or click the history chart to inspect a generation and a cell. The active-cell count and changed-cell count describe the selected generation.
- Toggle a neighborhood output to rerun the same initial row with a new rule. Initial-row edits also rerun the experiment and switch its pattern to custom. These edits use the active experiment and replace unsubmitted form changes.
- Edit the initial row by clicking it or entering a zero-based index and choosing **Toggle cell**. **Clear row** sets all starting cells off. Changing the width of a custom pattern requires choosing a new generated pattern first, or importing a correctly sized custom row.
- **Step** adds one generation after the last computed row. **Rerun** restores the configured generation count. **Reset** clears history to generation 0 while retaining that count for rerunning.
- Save/open JSON experiments to preserve parameters and the exact initial row. Saving uses the active experiment, not unsubmitted form edits, and preserves its configured generation count rather than additional manual steps. CSV exports contain every row in the current computed history. PNG exports include the selected-generation highlight.

Seeded random rows sample each cell independently with a 50% chance of being on. They use a deterministic Mulberry32 generator. The seed affects only random initial rows.

### Boundary modes

| Mode | Behavior |
| --- | --- |
| Hold edge cells | First and last visible cells retain their initial states. Only interior cells update. This matches the original library. |
| Wrap around | All cells update, and the first and last cells are neighbors. |
| Outside cells stay off | All visible cells update. Neighbors beyond the row are treated as off. |

## Compatibility with the original app

The compiled `WebAppCA.dll` initialization and `CellularAutomata.dll` update logic were inspected. The original defaults are preserved: Rule 110, 250 cells, 250 displayed rows, only the rightmost starting cell on, and held edge cells.

`tests/fixtures/original-ca.json` was generated directly by executing the original DLL: all 256 complete rules, six successive generations each, and initial row `01011001`. The test suite checks every resulting row against the new engine. This verifies rule ordering, synchronous updates, and held-edge behavior. The two additional boundary modes are tested separately.

The new renderer is browser-based and interactive. The old image endpoint rendered a 250×250 GIF; it is not needed for the new app.

## Validate and build

```sh
npm run check
npm test
npm run build
```

Twelve tests cover all-rule compatibility with the original DLL, original defaults, rule bits, known Rule 90 rows, boundary modes, seeded/custom starts, immutability, invalid imports, JSON round trips, limits, CSV, and examples. GitHub Actions validates pushes to `main` and pull requests.

The build copies only allowlisted browser files from `public/` to `dist/`. It excludes legacy ASP.NET files, DLL/PDB binaries, debug configuration, tests, Git metadata, and local settings. Relative asset paths support deployment under a repository subpath.

## Deploy to GitHub Pages

1. In **Settings → Pages**, select **GitHub Actions** as the source.
2. Open **Actions → Deploy GitHub Pages → Run workflow** on `main`.
3. The workflow checks, tests, builds, and deploys `dist/`. Its environment contains the live URL.

Publication is manual; CI alone does not publish changes. You can also host `dist/` on another static host without runtime environment variables. `_headers` supplies security headers where supported; an HTML Content Security Policy also applies on GitHub Pages.

## Original artifacts

`Default.aspx`, `CA.aspx`, `Web.config`, and `bin/` remain unmodified for reference. The C# source was not present. The original files are preserved in the first Git commit and excluded from web deployment.

No license has been added. Ownership and licensing remain with the repository owner.
