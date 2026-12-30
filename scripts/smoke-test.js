'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'js', 'topics.js'), 'utf8');
const context = vm.createContext({ console, Math });
vm.runInContext(source, context, { filename: 'js/topics.js' });
const topics = vm.runInContext('TOPICS', context);
assert.equal(topics.length, 14, 'Expected 14 lessons.');
const subjects = new Set(topics.map(topic => topic.subject));
for (const subject of ['Biology', 'Physics', 'Chemistry', 'Mathematics']) assert(subjects.has(subject), `Missing subject: ${subject}`);
const ids = new Set();
for (const topic of topics) {
  assert(topic.id && !ids.has(topic.id), `Missing or duplicate topic id: ${topic.id}`);
  ids.add(topic.id);
  assert(topic.title && topic.blurb, `Missing title/description: ${topic.id}`);
  assert(Array.isArray(topic.steps) && topic.steps.length, `Missing lesson steps: ${topic.id}`);
  assert(Array.isArray(topic.quiz) && topic.quiz.length >= 3, `Missing quiz: ${topic.id}`);
  assert(Array.isArray(topic.summary) && topic.summary.length, `Missing summary: ${topic.id}`);
  assert(typeof topic.draw === 'function' && typeof topic.init === 'function', `Missing simulation functions: ${topic.id}`);
  for (const [key, def] of Object.entries(topic.params || {})) {
    assert(Number.isFinite(def.value) && def.value >= def.min && def.value <= def.max, `Invalid slider default: ${topic.id}.${key}`);
  }
  for (const [index, question] of topic.quiz.entries()) {
    assert(question.q && Array.isArray(question.o) && question.o.length >= 2, `Invalid question: ${topic.id} #${index + 1}`);
    assert(Number.isInteger(question.a) && question.a >= 0 && question.a < question.o.length, `Invalid answer index: ${topic.id} #${index + 1}`);
    assert(question.w, `Missing quiz explanation: ${topic.id} #${index + 1}`);
  }
}
const app = fs.readFileSync(require('node:path').join(__dirname, '..', 'js', 'app.js'), 'utf8');
for (const id of ids) assert(app.includes(`'${id}'`), `3D scene branch not found for ${id}`);
assert(!app.includes('teacher-video') && !app.includes('data-video'), 'Video player UI should not be present.');
assert(app.includes('cl3d-overlay-labels'), '3D model overlay labels are missing.');
assert(app.includes('openInside') && app.includes('closeInside'), '3D component drill-down controls are missing.');
assert(app.includes('renderAuth') && app.includes("authRequest('me')"), 'Student login/session UI is missing.');
assert(app.includes("authRequest('logout'"), 'Student logout control is missing.');
assert(app.includes("authRequest(mode, values)"), 'Student login/registration submission is missing.');
assert(app.includes('buildGenericDetail'), 'Reusable internal/concept 3D breakdown builder is missing.');
assert(app.includes('camera.position.lerp(cameraGoal'), 'Smooth camera transition is missing.');
for (const label of ['Heart wall / myocardium','Alveolus','Renal cortex','Nuclear envelope','Golgi cisterna','F0 membrane channel','Chemical bond']) assert(app.includes(label), `Missing 3D breakdown example: ${label}`);
for (const label of ['Outer membrane','Intermembrane space','Inner membrane and cristae','Matrix','Mitochondrial DNA','Mitochondrial ribosome','ATP synthase']) assert(app.includes(label), `Missing mitochondrion cutaway component: ${label}`);
assert(fs.existsSync(require('node:path').join(__dirname, '..', '.env.example')), 'Missing .env.example');
assert(!fs.existsSync(require('node:path').join(__dirname, '..', '.env')), 'A private .env file must not be shipped in the ZIP.');
const server = fs.readFileSync(require('node:path').join(__dirname, '..', 'server.js'), 'utf8');
for (const route of ["'/api/auth/me'", "'/api/auth/login'", "'/api/auth/register'", "'/api/auth/logout'"]) {
  assert(server.includes("'/api/auth/'"), 'Authentication API routing is missing.');
}
assert(server.includes('scrypt') && server.includes('HttpOnly'), 'Secure password hashing or session cookies are missing.');
console.log(`ConceptLab smoke test passed: ${topics.length} lessons across ${[...subjects].join(', ')}.`);
