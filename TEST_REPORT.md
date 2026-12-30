# ConceptLab v3.2 — Test report

Date: 2026-12-20

## Passed

- `node --check js/app.js`
- `node --check js/topics.js`
- `npm test`
- Smoke test confirms all 14 lesson records, all four current subjects, lesson/quiz fields, all topic scene branches, the reusable 3D breakdown builder, smooth camera interpolation, and representative internal-detail scene labels.
- Local server returned the ConceptLab HTML at `http://localhost:3000/` during a basic HTTP check.
- ZIP archive integrity checked after packaging.

## Not verified

- Full interactive browser QA across every topic and GPU/browser combination.
- Visual correctness of every generated 3D shape and anchored label.
- Scientific review by biology, physics, chemistry or mathematics subject experts.
- Production performance on low-end phones.

The models are procedural teaching schematics. The detailed scenes are not medical scans or molecular-resolution assets. See `README.md` for scope and scientific limitations.
