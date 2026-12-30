# ConceptLab 3D Explorer — v3.2

ConceptLab is a browser-based interactive learning project for the 14 lessons currently included across Biology, Physics, Chemistry and Mathematics.

## Run locally

1. Install Node.js 18 or newer.
2. Open PowerShell in the folder containing `package.json`.
3. Run:

   ```powershell
   npm install
   Copy-Item .env.example .env
   npm start
   ```

4. Open `http://localhost:3000`.
5. Add your own API key to `.env` only if you want the server-backed AI teacher. Never commit or share `.env`.

Three.js is loaded from a CDN, so the 3D explorer requires an internet connection unless you change the dependency strategy.

## Student accounts

- Open the app and choose **Create student account** to register with a name, email address and password.
- Returning students can use **Log in** with the same email and password.
- Select **Log out** in the top navigation to end the current session.
- Passwords are stored on the server as salted scrypt hashes; the browser receives an HttpOnly session cookie.
- Student accounts are stored in `data/students.json`, created automatically after the first registration. Keep the `data` folder private and back it up securely.
- This is a lightweight starter authentication system for a locally hosted project. For a public school deployment, add HTTPS, email verification, account recovery, persistent session storage, backups and appropriate privacy/security review.
- Lesson progress continues to use the browser's existing local storage; it is not yet synced between devices or attached to student accounts.

## 3D explorer controls

- Drag the model to rotate it.
- Use the mouse wheel / trackpad to zoom.
- Select a visible 3D object or use its component label.
- Read the selected component's explanation.
- Choose **Explore inside / break down in 3D** to open a magnified component view.
- Use **Back to full model** to return to the topic model.
- In the detailed view, click its named 3D subcomponents to inspect their explanations and continue drilling down where a specific breakdown is implemented.

## What changed in v3.2

- Added a reusable 3D drill-down builder for selected structures across the existing lessons.
- Added specific educational breakdown scenes for examples including heart chambers and valves, lung airways and alveoli, brain regions, kidney regions, stomach layers, nucleus, Golgi apparatus, lysosome, atoms, molecular bonds, force diagrams and triangle geometry.
- Kept the dedicated mitochondrion cutaway with outer membrane, intermembrane space, inner membrane/cristae, matrix, mitochondrial DNA, ribosomes and ATP synthase.
- Added smooth camera movement into and out of detailed views.
- Added cleanup for dynamically created 3D detail geometry and visibility-aware picking.
- Extended the smoke test to check for the drill-down engine and representative subject-specific detail scenes.

## Scientific and scope limitations — read before presenting this as a finished product

- The project currently contains **14 lessons** in four subjects. It does not yet contain every topic in a complete school or university curriculum, and Computer Science / AI is not yet a separate subject catalogue.
- The 3D objects are procedural educational schematics, not photogrammetry, medical scans, molecular-resolution structures or professionally authored Blender assets.
- Some detailed views are subject-specific schematics; the generic fallback is explicitly a conceptual breakdown and must not be mistaken for a scientifically exact cutaway.
- The current detail registry covers representative structures. Not every mesh has a validated, multi-level internal model yet. A selected mesh can still be inspected and explained, but a scientifically accurate internal model requires a specific model and reference for that structure.
- Before classroom or clinical use, have subject experts verify geometry, terminology, explanations, scales and process animations. Replace schematic models with reviewed GLB/glTF assets as they become available.
- The smoke test checks JavaScript syntax-independent lesson data and source-level feature presence. It does not replace visual browser testing on different GPUs, browsers and screen sizes.

## Tests

```powershell
node --check js/app.js
node --check js/topics.js
npm test
```
