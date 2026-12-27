# Baseball Life

[Play fielding practice](https://bosox234.github.io/baseball-life/)

Drag the stick or tap to run. Dive adds reach and slows recovery. Tap a highlighted base to throw. Repeat keeps the same ball and runner speed. Keyboard controls include WASD, Shift, 1–4, R and Space. Practice results stay in this browser, separate from career saves.

## Development

Use Node 24. Run `npm ci` then `npm run dev`. Start a feature branch for each change. Update the changelog, run `npm test` and `npm run build`. Run `npx playwright install chromium` once before `npx playwright test`. Push reviewed changes to main to publish through GitHub Actions. Only dist is deployed.

- physics.ts holds the diamond geometry and drill generator.
- fielding.ts simulates the play and defensive decisions.
- render.ts draws the field and maps touches.
- main.ts connects controls, menus and local practice stats.
- scoring.mjs is an independent career scoring module.

The fielding drill models force plays at first and second. Tags, cutoffs and full games remain future work. Earlier batting and pitching previews are separate.
