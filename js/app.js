(function () {
  const app = document.getElementById('app');
  const authArea = document.getElementById('auth-area');
  let currentUser = null;
  let authReady = false;

  async function authRequest(path, payload) {
    const response = await fetch('/api/auth/' + path, {
      method: payload ? 'POST' : 'GET',
      headers: payload ? { 'Content-Type': 'application/json' } : {},
      credentials: 'same-origin',
      body: payload ? JSON.stringify(payload) : undefined
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  }

  function paintAuthArea() {
    authArea.innerHTML = '';
    if (!currentUser) return;
    authArea.append(
      el('span', { class: 'auth-welcome' }, ['Hi, ' + currentUser.name]),
      el('button', { class: 'auth-logout', type: 'button', onclick: async () => {
        try { await authRequest('logout', {}); currentUser = null; paintAuthArea(); route(); }
        catch (error) { window.alert(error.message); }
      } }, ['Log out'])
    );
  }

  function renderAuth() {
    app.innerHTML = '';
    const shell = el('section', { class: 'auth-shell' });
    const panel = el('div', { class: 'auth-panel' });
    const heading = el('h1', {}, ['Welcome to ConceptLab']);
    const intro = el('p', { class: 'auth-intro' }, ['Sign in to access your interactive science and mathematics lessons.']);
    const tabs = el('div', { class: 'auth-tabs' });
    const form = el('form', { class: 'auth-form' });
    const message = el('p', { class: 'auth-message', role: 'status', 'aria-live': 'polite' });
    let mode = 'login';

    function showForm() {
      form.innerHTML = '';
      message.textContent = '';
      tabs.innerHTML = '';
      [['login', 'Log in'], ['register', 'Create student account']].forEach(([value, label]) => {
        tabs.appendChild(el('button', { type: 'button', class: mode === value ? 'active' : '', onclick: () => { mode = value; showForm(); } }, [label]));
      });
      if (mode === 'register') {
        form.append(
          el('label', {}, ['Student name', el('input', { name: 'name', type: 'text', autocomplete: 'name', required: 'required', maxlength: '80', placeholder: 'Your name' })])
        );
      }
      form.append(
        el('label', {}, ['Email address', el('input', { name: 'email', type: 'email', autocomplete: 'email', required: 'required', maxlength: '254', placeholder: 'student@example.com' })]),
        el('label', {}, ['Password', el('input', { name: 'password', type: 'password', autocomplete: mode === 'login' ? 'current-password' : 'new-password', required: 'required', minlength: '8', placeholder: mode === 'login' ? 'Your password' : 'At least 8 characters' })]),
        el('button', { class: 'auth-submit', type: 'submit' }, [mode === 'login' ? 'Log in' : 'Create account'])
      );
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('.auth-submit');
      button.disabled = true;
      message.textContent = mode === 'login' ? 'Signing you in…' : 'Creating your account…';
      const values = Object.fromEntries(new FormData(form).entries());
      try {
        const result = await authRequest(mode, values);
        currentUser = result.user;
        paintAuthArea();
        route();
      } catch (error) {
        message.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    });

    panel.append(heading, intro, tabs, form, message,
      el('p', { class: 'auth-note' }, ['New to ConceptLab? Create a student account. Your password is stored securely as a one-way hash.'])
    );
    shell.appendChild(panel);
    app.appendChild(shell);
    showForm();
  }

  const SUBJ = ['Biology', 'Physics', 'Chemistry', 'Mathematics'];
  const KEY = 'conceptlab-progress-v1';

  function loadProg() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function saveProg(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { } }
  let PROG = loadProg();
  function markDone(id, score, total) {
    PROG[id] = { done: true, score, total };
    saveProg(PROG);
  }

  function el(tag, attrs, children) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === 'html') n.innerHTML = attrs[k];
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(c => n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
    return n;
  }
  const subjClass = s => s === 'Biology' ? 'bio' : s === 'Physics' ? 'phy' : s === 'Chemistry' ? 'chem' : 'math';

  function route() {
    if (!authReady) { app.innerHTML = '<p class="auth-loading">Checking your student session…</p>'; return; }
    if (!currentUser) { paintAuthArea(); return renderAuth(); }
    paintAuthArea();
    const h = location.hash.slice(2); // after '#/'
    app.innerHTML = '';
    if (!h) return renderHome();
    const [page, id] = h.split('/');
    const topic = TOPICS.find(t => t.id === id);
    if (!topic) return renderHome();
    if (page === 'lesson') return renderLesson(topic);
    if (page === 'quiz') return renderQuiz(topic);
    if (page === 'summary') return renderSummary(topic);
    renderHome();
  }
  window.addEventListener('hashchange', route);

  function renderHome() {
    const done = Object.keys(PROG).filter(k => PROG[k].done).length;
    app.append(
      el('div', { class: 'intro' }, [
        el('h1', {}, ['ConceptLab']),
        el('p', {}, ['Explore Biology, Physics, Chemistry and Mathematics through interactive 3D models, experiments and an AI tutor. Rotate models, select parts and change values to see what happens.']),
        el('p', { class: 'prog' }, [done + ' of ' + TOPICS.length + ' topics completed'])
      ])
    );
    let active = 'All';
    const grid = el('div', { class: 'grid' });
    function paint() {
      grid.innerHTML = '';
      TOPICS.filter(t => active === 'All' || t.subject === active).forEach(t => {
        const p = PROG[t.id];
        grid.appendChild(el('a', { class: 'card ' + subjClass(t.subject), href: '#/lesson/' + t.id }, [
          el('div', { class: 'sub' }, [t.subject]),
          el('h2', {}, [t.title]),
          el('p', {}, [t.blurb]),
          el('div', { class: 'score' }, [p && p.done ? ('Quiz: ' + p.score + ' / ' + p.total) : 'Not started'])
        ]));
      });
    }
    const filters = el('div', { class: 'filters' });
    ['All'].concat(SUBJ).forEach(s => {
      const b = el('button', { class: s === active ? 'on' : '', onclick: () => { active = s; [...filters.children].forEach(c => c.classList.toggle('on', c.textContent === s)); paint(); } }, [s]);
      filters.appendChild(b);
    });
    app.append(filters, grid);
    paint();
  }

  function backLink(t) { return el('a', { class: 'back', href: '#/' }, ['← All topics']); }

  // One subject-specific Three.js scene for every lesson. Models are stylised scientific
  // teaching models: interactive and anatomically/physically labelled, not medical imaging.
  function mount3D(host, topicId, getParams, onPartSelect) {
    if (!window.THREE) return null;
    const T = window.THREE;
    let renderer, scene, camera, root, raf, resizeHandler;
    let yaw = -.28, pitch = .12, pointerDown = null, time = 0;
    let cameraGoal = null, cameraLookGoal = null;
    const pickables = [], animated = [], disposable = [];
    const parts = [];
    const cellMito = [], plantCells = [], pathogens = [];
    let cellMembrane = null, mitochondrionDetail = null, detailMode = false, focusMode = false, homeCameraPosition = null;
    let detailToolbar = null;
    try {
      const width = Math.max(320, host.clientWidth || 720);
      renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(width, 440);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFSoftShadowMap;
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      host.appendChild(renderer.domElement);

      scene = new T.Scene();
      scene.background = new T.Color('#071426');
      scene.fog = new T.Fog('#071426', 13, 28);
      camera = new T.PerspectiveCamera(38, width / 440, .1, 100);
      camera.position.set(0, 1.2, 8.5);
      cameraGoal = camera.position.clone(); cameraLookGoal = new T.Vector3(0,0,0);
      scene.add(new T.HemisphereLight(0xcdeaff, 0x17213b, 2.15));
      const key = new T.DirectionalLight(0xffffff, 3.1); key.position.set(5, 8, 6); key.castShadow = true; scene.add(key);
      const fill = new T.PointLight(0x58aaff, 26, 24); fill.position.set(-5, 2, -4); scene.add(fill);
      const warm = new T.PointLight(0xffb66b, 10, 16); warm.position.set(3, -2, 5); scene.add(warm);
      root = new T.Group(); scene.add(root);
      const genericDetailRoot = new T.Group(); genericDetailRoot.visible = false; scene.add(genericDetailRoot);
      let genericDetailMeshes = []; let genericDetailMode = false;

      const material = (color, opts = {}) => new T.MeshPhysicalMaterial({
        color, roughness: opts.roughness ?? .36, metalness: opts.metalness ?? .04,
        transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1,
        transmission: opts.transmission ?? 0, thickness: opts.thickness ?? .25,
        clearcoat: opts.clearcoat ?? .18, side: opts.side ?? T.FrontSide,
        emissive: opts.emissive || color, emissiveIntensity: opts.glow ?? .025
      });
      const track = obj => { disposable.push(obj); return obj; };
      const sphere = (parent, pos, scale, color, name, detail, opts = {}) => {
        const mesh = new T.Mesh(new T.SphereGeometry(1, opts.segments || 40, 28), material(color, opts));
        mesh.position.set(...pos); mesh.scale.set(...scale); mesh.castShadow = true; mesh.receiveShadow = true;
        parent.add(mesh); track(mesh.geometry); return name ? addPart(mesh, name, detail) : mesh;
      };
      const box = (parent, pos, size, color, name, detail, opts = {}) => {
        const mesh = new T.Mesh(new T.BoxGeometry(...size), material(color, opts));
        mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true;
        parent.add(mesh); track(mesh.geometry); return name ? addPart(mesh, name, detail) : mesh;
      };
      const cylinder = (parent, pos, radiusTop, radiusBottom, height, color, name, detail, radial = 32) => {
        const mesh = new T.Mesh(new T.CylinderGeometry(radiusTop, radiusBottom, height, radial), material(color));
        mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true;
        parent.add(mesh); track(mesh.geometry); return name ? addPart(mesh, name, detail) : mesh;
      };
      const torus = (parent, pos, radius, tubeRadius, color, name, detail, rotation = [0,0,0]) => {
        const mesh = new T.Mesh(new T.TorusGeometry(radius, tubeRadius, 12, 88), material(color));
        mesh.position.set(...pos); mesh.rotation.set(...rotation); parent.add(mesh); track(mesh.geometry);
        return name ? addPart(mesh, name, detail) : mesh;
      };
      const tube = (parent, points, radius, color, name, detail) => {
        const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
        const geometry = new T.TubeGeometry(curve, Math.max(32, points.length * 10), radius, 12, false);
        const mesh = new T.Mesh(geometry, material(color)); mesh.castShadow = true; parent.add(mesh); track(geometry);
        return name ? addPart(mesh, name, detail) : mesh;
      };
      const addPart = (mesh, name, detail) => {
        mesh.userData.lessonPart = { name, detail };
        let ancestor=mesh, detailOnly=false;while(ancestor){if(ancestor===mitochondrionDetail||ancestor===genericDetailRoot){detailOnly=true;break;}ancestor=ancestor.parent;}
        if(detailOnly)mesh.userData.detailOnly=true;
        pickables.push(mesh); parts.push({ name, detail, detailOnly }); return mesh;
      };
      const floor = (y = -1.8, color = '#122943') => {
        const m = new T.Mesh(new T.CircleGeometry(5.8, 64), material(color, { roughness: .8 }));
        m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; root.add(m); track(m.geometry);
        const grid = new T.GridHelper(11, 22, '#31506d', '#19334d'); grid.position.y = y + .012; root.add(grid);
      };
      const arrow = (from, to, color, name, detail) => {
        const a = new T.ArrowHelper(new T.Vector3(...to).sub(new T.Vector3(...from)).normalize(), new T.Vector3(...from), new T.Vector3(...to).distanceTo(new T.Vector3(...from)), color, .25, .14);
        root.add(a);
        if (name) { const hit = sphere(root, to, [.18,.18,.18], color, name, detail, { glow: .18 }); hit.material.transparent = true; hit.material.opacity = .02; hit.material.depthWrite = false; }
        return a;
      };

      if (topicId === 'cell') {
        // Animal cell: membrane, cytoplasm, nucleus, mitochondria, ER, Golgi and vesicles.
        cellMembrane = sphere(root, [0,0,0], [2.65,1.82,1.72], '#49c9a5', null, null, { transparent:true, opacity:.20, transmission:.22, side:T.DoubleSide, roughness:.18 });
        parts.push({name:'Cell membrane',detail:'A thin, selectively permeable boundary that controls what enters and leaves the cell.'});
        sphere(root, [0,0,0], [2.48,1.68,1.58], '#7ddfc0', null, null, { transparent:true, opacity:.10, side:T.DoubleSide });
        parts.push({name:'Cytoplasm',detail:'The jelly-like interior where organelles sit and many chemical reactions take place.'});
        sphere(root, [-.15,.12,.12], [.72,.72,.68], '#8d72dc', 'Nucleus', 'The nucleus contains DNA and helps control cell activities.');
        sphere(root, [-.05,.18,.68], [.23,.23,.2], '#e8c8ff', 'Nucleolus', 'The nucleolus makes components that are used to build ribosomes.');
        for (let i=0;i<5;i++) {
          const g = new T.Group(); g.position.set(Math.cos(i*1.22)*1.45, Math.sin(i*1.7)*.86, Math.sin(i*1.22)*.95); g.rotation.set(.35*i,.5*i,.7*i); root.add(g);
          sphere(g,[0,0,0],[.47,.23,.22],'#ed9852','Mitochondrion','Mitochondria release usable energy during cellular respiration. They contain an outer membrane, an inner membrane folded into cristae, an intermembrane space and a matrix.');
          // Simplified cristae are visible folds of the inner membrane inside each mitochondrion.
          for(let j=-2;j<=2;j++) { const fold=torus(g,[j*.12,0,.10],.12,.022,'#9d4d39','Cristae','Cristae are folds of the inner mitochondrial membrane. They increase surface area for the reactions that help make ATP.',[Math.PI/2,0,0]); fold.scale.set(1,.55,1); }
          cellMito.push(g); animated.push({ type:'mito', object:g, phase:i*1.4 });
        }
        // Separate magnified cutaway model, opened when a mitochondrion is selected.
        mitochondrionDetail = new T.Group(); mitochondrionDetail.visible = false; scene.add(mitochondrionDetail);
        sphere(mitochondrionDetail,[0,0,0],[2.05,1.12,.72],'#e88950','Outer membrane','The outer membrane encloses the mitochondrion and helps regulate the movement of substances into and out of it.',{transparent:true,opacity:.30,side:T.DoubleSide,roughness:.22});
        sphere(mitochondrionDetail,[0,0,0],[1.78,.88,.57],'#f3b46f','Intermembrane space','The intermembrane space is the narrow region between the outer and inner mitochondrial membranes.',{transparent:true,opacity:.22,side:T.DoubleSide});
        sphere(mitochondrionDetail,[0,0,0],[1.57,.70,.46],'#b95f43','Matrix','The matrix is the innermost fluid-filled compartment. It contains enzymes, mitochondrial DNA and ribosomes.',{transparent:true,opacity:.38,side:T.DoubleSide});
        const cristaPath=[];
        for(let x=-1.35;x<=1.36;x+=.045){const wave=Math.sin((x+1.35)*7.1);cristaPath.push([x,.25+wave*.23,.48]);}
        tube(mitochondrionDetail,cristaPath,.075,'#ffe0a1','Inner membrane and cristae','The inner membrane folds inward to form cristae. The electron transport chain and ATP synthase are located here.');
        const dna=[];for(let i=0;i<=80;i++){const a=i/80*Math.PI*2;dna.push([Math.cos(a)*.42,-.16+Math.sin(a)*.19,.55]);}
        tube(mitochondrionDetail,dna,.035,'#72d6d0','Mitochondrial DNA','Mitochondria have a small circular DNA molecule that carries some of the instructions needed by the organelle.');
        for(let i=0;i<12;i++){const a=i*2.399,r=.35+(i%3)*.12;sphere(mitochondrionDetail,[Math.cos(a)*r,.18+Math.sin(a)*r*.45,.58],[.045,.045,.045],'#f8e3a0','Mitochondrial ribosome','Mitochondrial ribosomes help make proteins encoded by mitochondrial DNA.',{segments:12});}
        for(let i=0;i<5;i++){const x=-1.05+i*.52;sphere(mitochondrionDetail,[x,.52,.53],[.075,.12,.07],'#75e2ca','ATP synthase','ATP synthase is a protein complex in the inner membrane that produces ATP using the proton gradient.',{glow:.2});}
        for(let i=0;i<6;i++) {
          const g=new T.Group(); g.position.set(-1.25+i*.08,.65,-.55); g.rotation.z=-.35; root.add(g);
          for(let j=0;j<4;j++) { const m=torus(g,[0,j*.12,0],.28+j*.015,.045,'#42b8c4',null,null,[Math.PI/2,0,0]); m.scale.set(1.3,.58,1); }
        }
        tube(root,[[-.95,.9,-.25],[-.55,1.15,-.2],[.05,.98,-.15],[.65,1.12,-.2],[1.05,.8,-.1]],.055,'#56a8cf','Endoplasmic reticulum','A folded membrane network that helps make and transport proteins and lipids.');
        tube(root,[[-1.0,-.1,-.35],[-.65,.25,-.25],[-.25,.3,-.2],[.25,.1,-.25],[.7,-.1,-.2]],.045,'#77c6d8','Smooth endoplasmic reticulum','The smooth ER helps make lipids and supports detoxification and calcium storage.');
        for(let i=0;i<38;i++){const a=i*2.4,r=.85+(i%4)*.22;sphere(root,[Math.cos(a)*r,Math.sin(a)*r*.72,Math.sin(a*1.7)*.8],[.035,.035,.035],'#f4d36c','Ribosome','Ribosomes assemble amino acids into proteins.',{segments:12});}
        sphere(root,[1.1,-.92,.55],[.22,.22,.22],'#d779a8','Lysosome','A membrane-bound sac containing enzymes that break down waste and worn-out cell parts.');
        for(let i=0;i<3;i++) sphere(root,[1.35+i*.18,.65-i*.12,.5],[.12,.12,.12],'#7dd4e5','Transport vesicle','Small membrane sacs carry materials around or out of the cell.',{glow:.12});
        animated.push({type:'cell'});
        camera.position.set(0,2.1,7.7);
      } else if (topicId === 'humanbody') {
        // Semi-transparent torso with clearly separated organs for exploration.
        sphere(root,[0,.05,-.18],[1.18,2.1,.62],'#d9a98e',null,null,{transparent:true,opacity:.10,side:T.DoubleSide});
        sphere(root,[0,2.28,0],[.52,.58,.48],'#e9b99c',null,null,{transparent:true,opacity:.10,side:T.DoubleSide});
        sphere(root,[0,2.34,.05],[.43,.4,.4],'#d78caf','Brain','The brain processes information and coordinates movement, senses and body functions.');
        // Brain folds
        for(let i=0;i<5;i++) torus(root,[0,2.35,.18],.22+i*.035,.025,'#a96591',null,null,[i*.2,.4,0]);
        cylinder(root,[0,1.1,-.12],.12,.12,1.2,'#e5d6ba','Spinal cord','The spinal cord carries signals between the brain and the rest of the body.');
        sphere(root,[-.48,.75,.2],[.42,.78,.34],'#82b9e8','Left lung','The lungs exchange oxygen and carbon dioxide between air and blood.',{roughness:.25});
        sphere(root,[.48,.75,.2],[.42,.78,.34],'#82b9e8','Right lung','The lungs exchange oxygen and carbon dioxide between air and blood.',{roughness:.25});
        cylinder(root,[0,1.25,.28],.12,.15,.9,'#d5a36f','Trachea','The trachea carries air from the throat towards the lungs.');
        sphere(root,[.02,.55,.52],[.29,.42,.3],'#dc5e64','Heart','The heart is a muscular pump that sends blood to the lungs and the rest of the body.');
        tube(root,[[.02,.85,.52],[.02,1.05,.52],[.15,1.3,.48]],.09,'#c94e5c','Major blood vessel','Blood vessels carry blood between the heart and body tissues.');
        sphere(root,[-.55,-.05,.1],[.48,.28,.3],'#9b6252','Liver','The liver processes nutrients, makes bile and helps remove harmful substances from blood.');
        sphere(root,[.35,-.08,.18],[.32,.42,.28],'#e7a36f','Stomach','The stomach churns food and mixes it with acid and digestive enzymes.');
        const coil=[]; for(let i=0;i<=100;i++){const a=i*.28;coil.push([.0+Math.cos(a)*(.48+.07*Math.sin(i*.12)),-.72+Math.sin(a)*(.42+.06*Math.cos(i*.16)),.35]);}
        tube(root,coil,.075,'#e9c77c','Small intestine','The small intestine absorbs most nutrients from digested food.');
        const colon=[]; for(let i=0;i<=50;i++){const a=i/50*Math.PI*2;colon.push([Math.cos(a)*.62,-.7+Math.sin(a)*.5,.22]);}
        tube(root,colon,.11,'#c99b55','Large intestine','The large intestine absorbs water and forms solid waste.');
        sphere(root,[-.65,-.48,-.08],[.22,.34,.18],'#a95f86','Left kidney','The kidneys filter blood and remove wastes and extra water.');
        sphere(root,[.65,-.48,-.08],[.22,.34,.18],'#a95f86','Right kidney','The kidneys filter blood and remove wastes and extra water.');
        camera.position.set(0,1.0,8.4);
      } else if (topicId === 'resources') {
        floor(-1.65);
        // Landscape / water-cycle diorama.
        box(root,[-1.1,-1.4,0],[2.8,.35,1.9],'#4e8a55','Soil and forest floor','Soil supports plant roots and stores water and nutrients.');
        const forestParts=[];
        forestParts.push(cylinder(root,[-1.45,-.2,0],.12,.2,1.35,'#80573d','Tree trunk','The trunk supports the tree and transports water and sugars.'));
        for(const p of [[-1.45,.75,0],[-1.8,.35,.05],[-1.1,.35,.05]]) forestParts.push(sphere(root,p,[.65,.62,.58],'#3d9b69','Tree canopy','Leaves absorb light for photosynthesis and release water vapour through transpiration.'));
        box(root,[1.45,-1.42,0],[2.4,.22,1.8],'#277db8','Lake','Water is stored in lakes and moves through the water cycle.');
        sphere(root,[0,1.85,-.1],[.55,.55,.4],'#ffc45c','Sun','Solar energy warms surface water and drives evaporation.');
        for(let i=0;i<4;i++) sphere(root,[1.1+i*.25,1.05,-.1],[.48,.27,.34],'#d9e5ef','Cloud','Water vapour cools and condenses into tiny droplets that form clouds.');
        box(root,[2.65,-.95,-.1],[.7,.9,.7],'#6b7788','Factory','Factories produce useful goods but may release pollutants if emissions are not controlled.');
        cylinder(root,[2.65,-.25,-.1],.09,.12,.65,'#596579','Factory chimney','Chimneys release exhaust; pollution controls can reduce harmful emissions.');
        const smoke=[];for(let i=0;i<8;i++)smoke.push(sphere(root,[2.65+(i%2)*.12,.2+Math.floor(i/2)*.22,-.1],[.07,.07,.07],'#a7b2c0','Air pollution','Smoke and gases can pollute the air.'));
        const vapor=[]; for(let i=0;i<10;i++){const m=sphere(root,[.9+(i%3)*.18,-.95+(i%5)*.18,.3],[.045,.07,.045],'#78d9f1','Water vapour','Evaporation changes liquid water into water vapour.');vapor.push(m);}
        forestParts.forEach(m=>{m.userData.baseScaleY=m.scale.y;});
        animated.push({type:'waterCycle',objects:vapor});animated.push({type:'resources',forestParts,smoke});
        arrow([-0.1,-.65,.35],[-.1,.75,.35],'#65d8ed','Evaporation','Heat from the Sun changes liquid water into water vapour.');
        arrow([1.5,1.25,.35],[1.5,.1,.35],'#8dc7f2','Precipitation','Water droplets fall from clouds as rain or other precipitation.');
        camera.position.set(0,1.1,8.5);
      } else if (topicId === 'tissues') {
        // Plant shoot tip and magnified meristematic tissue.
        cylinder(root,[0,-.15,0],.24,.3,2.8,'#3e9c69','Plant stem','The stem supports leaves and transports water and sugars.');
        for(let i=0;i<5;i++){
          const y=-1.05+i*.52;
          box(root,[-1.35,y,.25],[.48,.42,.18],i%2?'#75bd8a':'#a8d98b','Plant tissue cell','A plant tissue is a group of similar cells working together.',{roughness:.3});
          box(root,[-.82,y,.25],[.48,.42,.18],'#7fc99a','Plant tissue cell','Cell walls give plant cells shape and support.');
        }
        for(let i=0;i<5;i++) plantCells.push(sphere(root,[.25+(i%2)*.25,1.25+i*.16,.1],[.22,.22,.2],'#b8df83','Meristematic cell','Meristematic cells divide to make new cells, allowing the plant to grow.'));
        sphere(root,[0,2.2,0],[.38,.5,.32],'#9bd37a','Shoot tip','The shoot apical meristem produces new cells for upward growth.');
        tube(root,[[.0,-1.4,-.1],[.0,-1.0,-.1],[.0,-.4,-.1],[.0,.2,-.1],[.0,.8,-.1],[.0,1.5,-.1]],.07,'#5a9fd0','Xylem vessel','Xylem carries water and dissolved minerals from roots towards leaves.');
        tube(root,[[.16,-1.4,-.12],[.16,-1,-.12],[.16,-.4,-.12],[.16,.2,-.12],[.16,.8,-.12],[.16,1.5,-.12]],.055,'#d58a55','Phloem vessel','Phloem transports sugars made during photosynthesis to other parts of the plant.');
        animated.push({type:'tissues',cells:plantCells});
        camera.position.set(0,1.0,8.2);
      } else if (topicId === 'illness') {
        sphere(root,[-.75,0,0],[.85,.72,.7],'#8f8ce1','White blood cell','White blood cells recognise pathogens and help defend the body.',{roughness:.28});
        sphere(root,[-.75,.05,.12],[.36,.29,.28],'#5a4ea7','White blood cell nucleus','The nucleus contains genetic material and controls the white blood cell.');
        // Spiky virus / pathogen
        const virus = sphere(root,[1.0,.2,.05],[.42,.42,.42],'#e86c65','Pathogen','A pathogen is a disease-causing organism or agent, such as a virus or bacterium.');
        for(let i=0;i<14;i++){const a=i*2.399;const start=[1+Math.cos(a)*.36,.2+Math.sin(a)*.36,.05+Math.sin(a*1.7)*.3];const end=[1+Math.cos(a)*.62,.2+Math.sin(a)*.62,.05+Math.sin(a*1.7)*.5];tube(root,[start,end],.035,'#f4b0a2',null,null);sphere(root,end,[.075,.075,.075],'#f4b0a2',null,null);}
        // Y-shaped antibody
        tube(root,[[.0,-.75,.2],[.0,-.35,.2],[.0,.0,.2],[-.3,.35,.2],[-.5,.55,.2]],.075,'#e6bb57','Antibody','Antibodies bind to matching antigens and help the immune system neutralise pathogens.');
        tube(root,[[.0,0,.2],[.3,.35,.2],[.5,.55,.2]],.075,'#e6bb57',null,null);
        for(let i=0;i<5;i++) sphere(root,[-1.4+i*.25,-1.15,.2],[.12,.12,.12],'#b5a7ee','Immune signal','Chemical signals help immune cells coordinate a response to infection.');
        for(let i=0;i<8;i++) pathogens.push(sphere(root,[.65+(i%4)*.28,-.75+Math.floor(i/4)*.48,.45],[.13,.13,.13],'#ee766b','Pathogen','Pathogens are disease-causing microorganisms or agents.'));
        animated.push({type:'pathogen',object:virus,base:virus.position.clone()});
        animated.push({type:'illness',pathogens});
        camera.position.set(0,.7,7.5);
      } else if (topicId === 'motion') {
        floor(-1.35);
        box(root,[0,-1.18,0],[9,.18,2.8],'#293e58','Road / track','A reference track helps compare the position of a moving object over time.');
        for(let i=0;i<12;i++) box(root,[-4.2+i*.76,-1.075,.02],[.42,.025,.035],'#d9e5ef',null,null);
        const car = new T.Group(); root.add(car);
        box(car,[0,-.48,0],[1.65,.42,.78],'#2878d0','Moving car','The car changes position with time. Velocity describes how quickly displacement changes.');
        const cabin=box(car,[-.12,-.12,0],[.86,.42,.68],'#91d4eb','Car cabin','The cabin protects passengers and moves with the car.');
        cabin.material.transparent=true; cabin.material.opacity=.86;
        for(const x of [-.55,.55]) for(const z of [-.42,.42]) {const w=cylinder(car,[x,-.78,z],.22,.22,.13,'#151d2c','Wheel','The wheels rotate as the car moves.',32);w.rotation.x=Math.PI/2;animated.push({type:'wheel',object:w});}
        const distMark=box(root,[0,-1.02,-.78],[.025,.025,.025],'#f6c45b','Position marker','Position tells where the car is relative to the chosen origin.');
        animated.push({type:'car',object:car,marker:distMark});
        camera.position.set(0,1.8,8.7);
      } else if (topicId === 'force') {
        floor(-1.3);
        box(root,[0,-1.16,0],[8,.18,2.6],'#52647a','Surface','The surface supports the block and can produce friction.');
        const block=box(root,[0,-.42,0],[1.5,1.25,1.2],'#3d82d5','Object / block','A net force changes an object’s velocity according to Newton’s second law.');
        const applied=arrow([-2.4,-.35,.2],[-.95,-.35,.2],'#f4bd55','Applied force','An applied force is a push or pull acting on an object.');
        const friction=arrow([2.2,-.95,.2],[.95,-.95,.2],'#e47770','Friction','Friction acts opposite to relative motion between surfaces in contact.');
        const normal=arrow([0,-1.0,.7],[0,.35,.7],'#64d8c5','Normal force','The normal force acts perpendicular to the contact surface.');
        animated.push({type:'force',object:block,applied,friction,normal});
        camera.position.set(0,1.6,8.2);
      } else if (topicId === 'sound') {
        // Speaker, longitudinal air-particle wave and ear.
        cylinder(root,[-3.0,0,0],.82,.82,.42,'#334b6c','Speaker','A speaker cone vibrates back and forth, disturbing nearby air particles.').rotation.z=Math.PI/2;
        sphere(root,[-2.76,0,0],[.62,.62,.12],'#6f8eaf','Speaker cone','The vibrating cone creates compressions and rarefactions in air.');
        for(let i=0;i<13;i++) for(let j=0;j<5;j++) {
          const x=-2.0+i*.42,y=-.85+j*.42,z=.15;
          const m=sphere(root,[x,y,z],[.055,.055,.055],'#63b8e8','Air particle','Air particles vibrate back and forth; the disturbance travels through the air.',{segments:16});
          animated.push({type:'air',object:m,base:m.position.clone(),phase:i*.65+j*.15});
        }
        sphere(root,[3.15,.05,0],[.42,.75,.3],'#e3ad8b','Ear','The ear detects sound vibrations and converts them into signals interpreted by the brain.');
        tube(root,[[3.15,.05,.1],[3.45,.1,.1],[3.55,-.15,.1]],.06,'#c88768','Ear canal','The ear canal directs sound waves towards the eardrum.');
        for(let i=0;i<3;i++) torus(root,[-1.7+i*.75,0,-.05],.38+i*.14,.018,'#58c7ee',null,null,[0,Math.PI/2,0]);
        camera.position.set(0,1.0,9.2);
      } else if (topicId === 'matter') {
        floor(-1.55);
        const particles=[];
        for(let i=0;i<36;i++) {
          const m=sphere(root,[0,0,0],[.12,.12,.12],'#55b8ec','Matter particle','All matter is made of tiny particles. Their arrangement and movement differ in solids, liquids and gases.',{roughness:.25,glow:.05});
          const row=Math.floor(i/6), col=i%6;
          const solid=[-1.05+col*.42,-.95+row*.38,0];
          const angle=i*2.399, r=.55+Math.sqrt(i/36)*1.35;
          const liquid=[Math.cos(angle)*r*.72,Math.sin(angle)*r*.58,Math.sin(i*1.7)*.35];
          const gas=[-2.1+(i%6)*.84,-1.05+Math.floor(i/6)*.43,Math.sin(i*1.1)*.55];
          particles.push({object:m,solid,liquid,gas,phase:i*.7});
        }
        animated.push({type:'matter',particles});
        camera.position.set(0,1.2,7.8);
      } else if (topicId === 'molecules') {
        const molecules=[];
        for(let i=0;i<4;i++) {
          const g=new T.Group();g.position.set((i%2)*2.1-.95,Math.floor(i/2)*1.55-.7,0);root.add(g);
          const o=sphere(g,[0,0,0],[.34,.34,.34],'#e95c54','Oxygen atom','Oxygen attracts shared electrons strongly in a water molecule.');
          const h1=sphere(g,[-.48,.34,0],[.2,.2,.2],'#e8edf4','Hydrogen atom','A water molecule contains two hydrogen atoms bonded to one oxygen atom.');
          const h2=sphere(g,[.48,.34,0],[.2,.2,.2],'#e8edf4','Hydrogen atom','A water molecule contains two hydrogen atoms bonded to one oxygen atom.');
          const b1=cylinder(g,[-.25,.18,0],.055,.055,.58,'#d5e2f0','Covalent bond','A covalent bond forms when atoms share electrons.');b1.rotation.z=-.95;
          const b2=cylinder(g,[.25,.18,0],.055,.055,.58,'#d5e2f0','Covalent bond','A covalent bond forms when atoms share electrons.');b2.rotation.z=.95;
          molecules.push({group:g,atoms:[o,h1,h2],bonds:[b1,b2]});
        }
        animated.push({type:'molecules',molecules});
        camera.position.set(0,1.1,8.2);
      } else if (topicId === 'atom') {
        const nucleus=new T.Group();root.add(nucleus);
        const nucleons=[];
        for(let i=0;i<22;i++) {
          const a=i*2.399,r=.18*Math.sqrt(i+1),m=sphere(nucleus,[Math.cos(a)*r,Math.sin(a)*r,((i%3)-1)*.13],[.17,.17,.17],i%2?'#9ba8bb':'#ed6c5d',i%2?'Neutron':'Proton',i%2?'A neutron has no electric charge and contributes to the mass of the nucleus.':'A proton has a positive charge; the number of protons identifies the element.');
          nucleons.push(m);
        }
        [1.15,2.0].forEach((r,i)=>torus(root,[0,0,0],r,.018,i?'#7c91ef':'#51d6e7',i?'Second electron shell':'First electron shell','Electron shells are simplified energy-level guides used in the Bohr model.',[i*.6,.2+i*.5,i*.25]));
        const electrons=[];for(let i=0;i<10;i++){const e=sphere(root,[0,0,0],[.11,.11,.11],'#56b7ff','Electron','Electrons have a negative charge and occupy regions around the nucleus.');electrons.push(e);}
        animated.push({type:'atom',nucleons,electrons});
        camera.position.set(0,1.0,7.6);
      } else if (topicId === 'geometry') {
        floor(-1.55);
        const cube=box(root,[-1.55,0,0],[1.25,1.25,1.25],'#4f94e8','Cube','A cube has six equal square faces, twelve equal edges and eight vertices.');
        const sphereObj=sphere(root,[.35,.05,0],[.72,.72,.72],'#e9a75d','Sphere','A sphere has one curved surface and no edges or vertices.');
        const cyl=cylinder(root,[1.9,0,0],.58,.58,1.35,'#5ac5a4','Cylinder','A cylinder has two circular faces and one curved surface.');
        const solids=[cube,sphereObj,cyl];solids.forEach(m=>{m.userData.baseScale=m.scale.clone();});animated.push({type:'geometry',objects:solids});
        camera.position.set(0,1.0,7.8);
      } else if (topicId === 'coordinates') {
        floor(-1.6);
        const axisMat=material('#c3d8ee',{metalness:.2});
        const xAxis=new T.Mesh(new T.BoxGeometry(6.5,.025,.025),axisMat);xAxis.position.set(0,-.15,0);root.add(xAxis);
        const yAxis=new T.Mesh(new T.BoxGeometry(.025,4.5,.025),axisMat);yAxis.position.set(0,1.05,0);root.add(yAxis);
        for(let i=-3;i<=3;i++){box(root,[i,-.15,0],[.025,.08,.08],'#a6bdd5',null,null);box(root,[0,i*.55+.0,0],[.08,.025,.08],'#a6bdd5',null,null);}
        const point=sphere(root,[1.5,1.5,.1],[.18,.18,.18],'#f2c45c','Coordinate point (x, y)','A point on a coordinate plane is located by its horizontal x-value and vertical y-value.');
        const origin=sphere(root,[0,-.15,.1],[.1,.1,.1],'#e8edf4','Origin','The origin is the point (0, 0), where the axes cross.');
        const line=tube(root,[[0,-.15,.05],[1.5,1.5,.05]],.025,'#66d7c2','Position vector','A vector from the origin to a point shows its position in the coordinate plane.');
        animated.push({type:'coordinates',point,line});
        camera.position.set(0,1.0,8.2);
      } else if (topicId === 'triangles') {
        floor(-1.6);
        const a=[-1.6,-1.0,.1],b=[1.6,-1.0,.1],c=[.25,1.35,.1];
        tube(root,[a,b,c,a],.045,'#6abce8','Triangle','A triangle is a polygon with three sides and three interior angles.');
        sphere(root,a,[.11,.11,.11],'#f2c45c','Vertex A','A vertex is a corner where two sides meet.');
        sphere(root,b,[.11,.11,.11],'#f2c45c','Vertex B','A vertex is a corner where two sides meet.');
        sphere(root,c,[.11,.11,.11],'#f2c45c','Vertex C','A vertex is a corner where two sides meet.');
        tube(root,[[.25,-1.0,.12],[.25,1.35,.12]],.025,'#d8e4f0','Height','The height is the perpendicular distance from a vertex to the opposite side.');
        animated.push({type:'triangle',points:[a,b,c]});
        camera.position.set(0,1.0,8.0);
      } else {
        // Defensive fallback: a labelled 3D topic marker rather than a blank viewport.
        sphere(root,[0,0,0],[1,1,1],'#55b8ec', '3D concept model', 'Explore this topic using the lesson explanation and quiz.');
      }

      homeCameraPosition=camera.position.clone();
      if(mitochondrionDetail)mitochondrionDetail.traverse(obj=>{if(obj.userData.lessonPart)obj.userData.detailOnly=true;});
      function clearGenericDetail(){
        const removed = new Set();
        for(const obj of genericDetailMeshes){
          obj.traverse?.(child=>removed.add(child));
          obj.traverse?.(child=>{if(child.geometry)child.geometry.dispose();if(child.material){if(Array.isArray(child.material))child.material.forEach(m=>m.dispose());else child.material.dispose();}});
          genericDetailRoot.remove(obj);
        }
        for(let i=pickables.length-1;i>=0;i--)if(removed.has(pickables[i]))pickables.splice(i,1);
        genericDetailMeshes=[];
      }
      function buildGenericDetail(partName, partDetail){
        clearGenericDetail();
        const key=String(partName||'').toLowerCase();
        const add=(obj)=>{genericDetailRoot.add(obj);genericDetailMeshes.push(obj);obj.traverse(child=>{if(child.userData.lessonPart)child.userData.detailOnly=true;});return obj;};
        const s=(pos,scale,color,name,detail,opts={})=>add(sphere(genericDetailRoot,pos,scale,color,name,detail,{segments:36,...opts}));
        const c=(pos,rt,rb,h,color,name,detail)=>add(cylinder(genericDetailRoot,pos,rt,rb,h,color,name,detail));
        const t=(pos,r,tr,color,name,detail,rot=[0,0,0])=>add(torus(genericDetailRoot,pos,r,tr,color,name,detail,rot));
        const line=(pts,r,color,name,detail)=>add(tube(genericDetailRoot,pts,r,color,name,detail));
        const intro='Magnified educational breakdown. The geometry is schematic; use the named components and explanations to understand the structure.';
        if(key.includes('heart')){
          s([0,0,0],[1.65,1.25,.62],'#b94f64','Heart wall / myocardium','The myocardium is cardiac muscle that contracts to pump blood.');
          s([-.62,.12,.48],[.48,.76,.16],'#b9dff4','Right atrium','Receives deoxygenated blood returning from the body.');
          s([.62,.12,.48],[.48,.76,.16],'#e8a0a5','Left atrium','Receives oxygenated blood from the lungs.');
          s([-.62,-.72,.48],[.48,.58,.16],'#6e9fce','Right ventricle','Pumps blood to the lungs through the pulmonary artery.');
          s([.62,-.72,.48],[.48,.58,.16],'#d86a73','Left ventricle','Pumps blood to the body through the aorta.');
          line([[0,-1.15,.65],[0,1.0,.65]],.055,'#f4d8a0','Interventricular septum','A muscular wall separates the right and left ventricles.');
          t([-.62,-.35,.68],.25,.07,'#f4d36f','Tricuspid valve','Controls flow from the right atrium to the right ventricle.');
          t([.62,-.35,.68],.25,.07,'#f4d36f','Mitral valve','Controls flow from the left atrium to the left ventricle.');
          c([.15,1.55,0],.22,.3,.95,'#cf515b','Aorta','Carries oxygenated blood from the left ventricle to the body.');
          c([-.65,1.45,0],.18,.22,.8,'#568fc7','Vena cava','Returns deoxygenated blood from the body to the right atrium.');
        }else if(key.includes('lung')){
          c([0,1.35,0],.18,.18,.9,'#e4c49b','Trachea','The trachea conducts air toward the lungs.');
          line([[0,.95,0],[-.55,.45,0],[-.9,.05,0]],.12,'#e7a0b4','Left bronchus','The left bronchus carries air into the left lung.');
          line([[0,.95,0],[.55,.45,0],[.9,.05,0]],.12,'#e7a0b4','Right bronchus','The right bronchus carries air into the right lung.');
          for(let i=0;i<14;i++){let a=i*2.4,r=.35+(i%4)*.18,x=Math.cos(a)*r,y=-.2+Math.sin(a)*r*.7,z=.25+(i%3)*.12;s([x,y,z],[.13,.13,.13],'#f3b6c5','Alveolus','Tiny air sacs where oxygen and carbon dioxide diffuse between air and blood.');}
          line([[-.9,.05,0],[-1.25,-.35,.1],[-1.35,-.65,.1]],.055,'#d68aa3','Bronchioles','Small branching airways that lead to alveolar sacs.');
        }else if(key.includes('brain')){
          s([0,.2,0],[1.35,.85,.7],'#bd7fa7','Cerebral cortex','The folded outer layer of the cerebrum supports perception, language, memory and voluntary action.');
          s([0,-.75,-.05],[.58,.38,.5],'#d6a2c1','Cerebellum','Helps coordinate movement, balance and motor learning.');
          c([0,-1.25,-.1],.2,.28,.75,'#d6a2c1','Brainstem','Connects the brain with the spinal cord and helps regulate essential functions.');
          line([[-.95,.25,.25],[0,.35,.55],[.95,.25,.25]],.045,'#f3d6e5','Corpus callosum (schematic)','A large bundle of nerve fibres connecting the two cerebral hemispheres.');
        }else if(key.includes('kidney')){
          s([0,0,0],[1.35,1.5,.38],'#a95f86','Renal cortex','The outer region contains renal corpuscles and parts of the tubules.');
          s([0,0,.18],[1.05,1.18,.28],'#d28eaa','Renal medulla','The inner region contains renal pyramids and collecting ducts.');
          s([0,-.05,.42],[.35,.55,.12],'#f1d7a1','Renal pelvis','Collects urine and funnels it into the ureter.');
          c([0,-1.45,.4],.1,.14,.75,'#e5c98f','Ureter','Carries urine from the kidney to the urinary bladder.');
          for(let i=0;i<7;i++)s([-.75+i*.25,.25+(i%2)*.22,.48],[.11,.34,.09],'#9c587e','Renal pyramid','A medullary region containing loops of Henle and collecting ducts.');
        }else if(key.includes('stomach')){
          s([0,0,0],[1.45,1.05,.42],'#d88d76','Stomach wall','The wall contains layers of tissue that protect, mix and move stomach contents.');
          s([0,0,.25],[1.12,.72,.22],'#f0b9a0','Mucosa','The inner lining secretes mucus, acid and digestive enzymes.');
          s([0,0,.43],[.8,.42,.12],'#f5d9a4','Lumen','The hollow space where food mixes with gastric juice.');
          for(let i=0;i<5;i++)line([[-.7+i*.3,.45,.48],[-.62+i*.3,.1,.5],[-.7+i*.3,-.35,.48]],.025,'#a64f50','Gastric gland','Glands in the mucosa release substances involved in digestion.');
          t([0,0,-.05],.95,.12,'#b96c62','Muscle layers','Smooth muscle layers churn food and move it toward the small intestine.');
        }else if(key.includes('nucleus')){
          s([0,0,0],[1.4,1.15,.38],'#7966c7','Nuclear envelope','A double membrane separates the nucleus from the cytoplasm.');
          s([0,0,.28],[1.05,.82,.2],'#9b8be0','Nucleoplasm','The fluid-like interior of the nucleus.');
          for(let i=0;i<8;i++){let a=i*Math.PI/4;t([Math.cos(a)*1.12,Math.sin(a)*.88,.2],.11,.045,'#f2d17d','Nuclear pore','A pore complex regulates transport between nucleus and cytoplasm.');}
          line([[-.7,.25,.48],[-.2,.5,.5],[.25,-.1,.5],[.75,.28,.48]],.035,'#e6a6d1','Chromatin','DNA wrapped around proteins; it condenses into chromosomes during cell division.');
          s([.25,-.35,.52],[.28,.24,.16],'#e5a3cb','Nucleolus','Produces ribosomal RNA and assembles ribosome subunits.');
        }else if(key.includes('golgi')){
          for(let i=0;i<6;i++){let y=(i-2.5)*.22;t([0,y,0],.72-i*.035,.055,'#e8a75c','Golgi cisterna','Flattened membrane sacs modify, sort and package proteins and lipids.');}
          for(let i=0;i<10;i++){let a=i*2.4;s([Math.cos(a)*1.0,Math.sin(a)*.72,.15],[.10,.10,.10],'#72c8dc','Transport vesicle','Small membrane-bound sacs carry cargo to or from the Golgi apparatus.');}
        }else if(key.includes('lysosome')){
          s([0,0,0],[1.2,1.0,.55],'#d47a9e','Lysosomal membrane','A membrane encloses the acidic digestive compartment.');
          for(let i=0;i<22;i++){let a=i*2.4,r=.2+(i%4)*.15;s([Math.cos(a)*r,Math.sin(a)*r,.5],[.07,.07,.07],'#f4d36f','Hydrolytic enzyme','Enzymes break down macromolecules and worn-out cell components.');}
          s([0,0,.25],[.72,.58,.28],'#e6a6c0','Acidic lumen','The low-pH interior supports lysosomal digestive enzymes.');
        }else if(key.includes('mitochond')){
          // Mitochondria use the dedicated cutaway model created above.
          return false;
        }else if(key.includes('atp synthase')){
          t([0,0,0],.68,.10,'#78c9d8','F0 membrane channel','The F0 portion is embedded in the inner mitochondrial membrane and provides a proton-driven rotary motor.');
          c([0,.48,0],.16,.16,.9,'#e7c16e','Central stalk','Rotation of the central stalk couples the membrane motor to the catalytic head.');
          s([0,1.05,0],[.52,.32,.42],'#e9a15c','F1 catalytic head','The F1 portion contains catalytic sites that help synthesize ATP from ADP and inorganic phosphate.');
          for(let i=0;i<3;i++){let a=i*Math.PI*2/3;s([Math.cos(a)*.52,1.05,Math.sin(a)*.42],[.15,.15,.15],'#f5d77d','Catalytic beta subunit','Beta subunits contain catalytic sites involved in ATP synthesis.');}
        }else if(key.includes('crista')||key.includes('inner membrane')){
          line([[-1.3,0,0],[-.9,.35,0],[-.5,0,0],[-.1,.35,0],[.3,0,0],[.7,.35,0],[1.1,0,0]],.09,'#e7a45e','Crista fold','Cristae are folds of the inner mitochondrial membrane that increase membrane surface area.');
          for(let i=0;i<5;i++)s([-.95+i*.48,.52,.1],[.09,.16,.08],'#74d3c9','Respiratory protein complex','Protein complexes in the inner membrane transfer electrons and contribute to the proton gradient.');
          s([0,-.55,0],[.5,.22,.25],'#7bc8ef','Intermembrane-facing proton gradient','Protons accumulate on the intermembrane-space side, storing electrochemical potential energy.');
        }else if(key.includes('matrix')){
          s([0,0,0],[1.25,.85,.5],'#d18b58','Mitochondrial matrix','The matrix contains enzymes for pyruvate oxidation and the citric acid cycle, along with mitochondrial DNA and ribosomes.');
          line([[-.8,.25,.45],[-.35,.48,.45],[.1,.18,.45],[.55,.42,.45]],.035,'#72d6d0','Mitochondrial DNA','Mitochondrial DNA encodes a small subset of mitochondrial proteins and RNAs.');
          for(let i=0;i<8;i++)s([-.7+(i%4)*.45,-.35+Math.floor(i/4)*.35,.5],[.06,.06,.06],'#f8e3a0','Mitochondrial ribosome','Mitochondrial ribosomes translate proteins encoded by mitochondrial DNA.');
        }else if(key.includes('atom')){
          s([0,0,0],[.48,.48,.48],'#e46d63','Atomic nucleus','The nucleus contains protons and neutrons and accounts for most of an atom’s mass.');
          for(let i=0;i<3;i++)t([0,0,0],.95+i*.42,.012,'#7bc8ef','Electron shell (Bohr-style)','A simplified energy-level ring; real electrons are described by quantum orbitals, not fixed circular paths.');
          for(let i=0;i<6;i++){let a=i*Math.PI/3;s([Math.cos(a)*1.1,Math.sin(a)*.8,.08],[.09,.09,.09],'#70d6ed','Electron (schematic)','Electrons occupy quantum states around the nucleus.');}
        }else if(key.includes('molecule')||key.includes('bond')||key.includes('water')){
          const colors=['#e76e65','#70b9e8','#f0d16f','#b68be5'];
          const pts=[[-.75,0,0],[.75,0,0],[0,.8,0],[0,-.8,0],[0,0,.8]];
          for(let i=0;i<pts.length;i++)s(pts[i],[.25,.25,.25],colors[i%colors.length],'Atom in molecule','Atoms are joined by chemical bonds in a defined molecular arrangement.');
          for(let i=1;i<pts.length;i++)line([pts[0],pts[i]],.055,'#dce8f5','Chemical bond','A chemical bond is an interaction that holds atoms together.');
        }else if(key.includes('force')||key.includes('object')||key.includes('block')){
          s([0,0,0],[.85,.85,.85],'#3d82d5','Object / mass','The object has inertia; its motion changes when the net external force is non-zero.');
          line([[0,0,0],[1.65,0,0]],.055,'#e76d67','Applied force','An external force can accelerate the object.');
          line([[0,-.2,0],[-1.35,-.2,0]],.055,'#e8c56c','Friction','Friction acts opposite relative motion or its tendency.');
          line([[0,.2,0],[0,1.35,0]],.055,'#7bd0e8','Normal force','The support force acts perpendicular to the contact surface.');
          line([[0,-.2,0],[0,-1.35,0]],.055,'#b9a4e8','Weight','Gravitational force acts toward Earth’s centre.');
        }else if(key.includes('triangle')||key.includes('vertex')||key.includes('height')){
          line([[-1,-.7,0],[1,-.7,0],[0,1,0],[-1,-.7,0]],.045,'#6abce8','Triangle sides','A triangle is bounded by three line segments.');
          for(const [n,pt] of [['Vertex A',[-1,-.7,.05]],['Vertex B',[1,-.7,.05]],['Vertex C',[0,1,.05]]])s(pt,[.12,.12,.12],'#f2c45c',n,'A vertex is a corner where two sides meet.');
          line([[0,1,.08],[0,-.7,.08]],.025,'#d8e4f0','Altitude','The altitude is perpendicular to the opposite side (or its extension).');
        }else{
          // Honest generic concept breakdown, not presented as a scientifically exact anatomical cutaway.
          s([0,0,0],[1.25,1.05,.48],'#4d9eaf','Main structure',partDetail||intro);
          s([0,0,.35],[.82,.68,.18],'#75c9bd','Functional region','A schematic region used to explain how the selected concept is organized.');
          t([0,0,.45],.95,.055,'#f0c36b','Boundary / interface','A boundary separates regions or defines where interactions occur.');
          for(let i=0;i<5;i++){let a=i*Math.PI*2/5;s([Math.cos(a)*1.35,Math.sin(a)*.9,.1],[.12,.12,.12],'#8eb4ed','Subcomponent '+(i+1),'A conceptual subcomponent. Consult the lesson explanation for the scientifically relevant role.');}
        }
        genericDetailRoot.visible=true;
        genericDetailMode=true;
        return true;
      }

      const raycaster=new T.Raycaster(), pointer=new T.Vector2();
      const canvas=renderer.domElement;
      const labelLayer=document.createElement('div'); labelLayer.className='cl3d-overlay-labels'; host.appendChild(labelLayer);
      const labelTargets=[]; const labelNames=new Set();
      for(const obj of pickables){const part=obj.userData.lessonPart;if(!part||obj.userData.detailOnly||labelNames.has(part.name)||labelTargets.length>=11)continue;labelNames.add(part.name);const tag=document.createElement('button');tag.type='button';tag.className='cl3d-overlay-label';tag.textContent=part.name;tag.title='Select '+part.name;tag.addEventListener('click',()=>{if(onPartSelect)onPartSelect(part);});labelLayer.appendChild(tag);labelTargets.push({obj,tag});}
      if(mitochondrionDetail){const detailNames=new Set();mitochondrionDetail.traverse(obj=>{const part=obj.userData.lessonPart;if(!part||detailNames.has(part.name)||labelTargets.length>=20)return;detailNames.add(part.name);const tag=document.createElement('button');tag.type='button';tag.className='cl3d-overlay-label';tag.textContent=part.name;tag.title='Select '+part.name;tag.addEventListener('click',()=>{if(onPartSelect)onPartSelect(part);});labelLayer.appendChild(tag);labelTargets.push({obj,tag,detail:true});});}
      const projected=new T.Vector3();
      function openInside(partName){
        const selected=parts.find(p=>p.name===partName&&!p.detailOnly)||{name:partName,detail:''};
        if(String(partName).toLowerCase().includes('mitochond')&&mitochondrionDetail){
          detailMode=true;genericDetailMode=false;genericDetailRoot.visible=false;focusMode=false;root.visible=false;mitochondrionDetail.visible=true;cameraGoal.set(0,.25,6.4);cameraLookGoal.set(0,0,0);yaw=0;pitch=0;
          if(onPartSelect)onPartSelect({name:'Mitochondrion — internal structure',detail:'Magnified cutaway: explore the outer membrane, intermembrane space, inner membrane and cristae, matrix, mitochondrial DNA, ribosomes and ATP synthase. This is a simplified educational model, not a scale-accurate molecular structure.'});
        } else {
          if(!buildGenericDetail(partName,selected.detail))return false;
          detailMode=true;focusMode=false;root.visible=false;if(mitochondrionDetail)mitochondrionDetail.visible=false;
          cameraGoal.set(0,.2,6.2);cameraLookGoal.set(0,0,0);yaw=0;pitch=0;
          if(onPartSelect)onPartSelect({name:partName+' — internal / concept breakdown',detail:'Explore the named 3D subcomponents in this magnified view. '+(selected.detail||'')+' The geometry is an educational schematic; it is not a scale-accurate scan or a substitute for a verified specialist model.'});
        }
        if(detailToolbar)detailToolbar.hidden=false;
        return true;
      }
      function closeInside(){detailMode=false;genericDetailMode=false;focusMode=false;root.visible=true;genericDetailRoot.visible=false;if(mitochondrionDetail)mitochondrionDetail.visible=false;cameraGoal.copy(homeCameraPosition);cameraLookGoal.set(0,0,0);if(detailToolbar)detailToolbar.hidden=true;}
      detailToolbar=document.createElement('div');detailToolbar.className='cl3d-detail-toolbar';detailToolbar.hidden=true;
      const closeDetail=document.createElement('button');closeDetail.type='button';closeDetail.textContent='← Back to full model';closeDetail.addEventListener('click',closeInside);detailToolbar.appendChild(closeDetail);host.appendChild(detailToolbar);
      canvas.addEventListener('pointerdown',e=>{pointerDown={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId);});
      canvas.addEventListener('pointermove',e=>{if(!pointerDown)return;yaw+=(e.clientX-pointerDown.x)*.0075;pitch=Math.max(-1.05,Math.min(1.05,pitch+(e.clientY-pointerDown.y)*.0055));pointerDown.x=e.clientX;pointerDown.y=e.clientY;});
      canvas.addEventListener('pointerup',e=>{
        if(pointerDown&&Math.hypot(e.clientX-pointerDown.startX,e.clientY-pointerDown.startY)<5){
          const r=canvas.getBoundingClientRect();pointer.x=((e.clientX-r.left)/r.width)*2-1;pointer.y=-((e.clientY-r.top)/r.height)*2+1;
          raycaster.setFromCamera(pointer,camera);const activePickables=pickables.filter(obj=>{if(!!obj.userData.detailOnly!==detailMode)return false;let node=obj;while(node){if(!node.visible)return false;node=node.parent;}return true;});const hit=raycaster.intersectObjects(activePickables,true)[0];
          if(hit){let obj=hit.object;while(obj&&!obj.userData.lessonPart)obj=obj.parent;if(obj&&obj.userData.lessonPart&&onPartSelect)onPartSelect(obj.userData.lessonPart);}
        } pointerDown=null;
      });
      canvas.addEventListener('pointercancel',()=>{pointerDown=null;});
      canvas.addEventListener('wheel',e=>{e.preventDefault();camera.position.z=Math.max(3.2,Math.min(13,camera.position.z+e.deltaY*.006));cameraGoal.copy(camera.position);},{passive:false});

      const update=()=>{
        const p=getParams()||{};time+=.016;root.rotation.y=yaw;root.rotation.x=pitch;
        if(cameraGoal){camera.position.lerp(cameraGoal,.085);camera.lookAt(cameraLookGoal);}
        animated.forEach(item=>{
          if(item.type==='mito') item.object.rotation.y+=.004;
          if(item.type==='tissues') item.cells.forEach((m,i)=>{m.visible=i<Math.max(0,Math.min(5,Number(p.rate??6)));});
          if(item.type==='illness') {const protection=Math.min(.95,(Number(p.vacc??0)+Number(p.hyg??0))*.005);item.pathogens.forEach((m,i)=>{m.visible=i>=Math.floor(protection*item.pathogens.length);});}
          if(item.type==='cell') {cellMito.forEach((m,i)=>{m.visible=i<Math.max(0,Math.min(5,Number(p.mito??3)));});if(cellMembrane)cellMembrane.material.opacity=.08+.25*(Number(p.membrane??100)/100);}
          if(item.type==='waterCycle') item.objects.forEach((m,i)=>{m.position.y=-.95+((time*.35+i*.19)%2.2);m.material.opacity=.35+.5*Math.abs(Math.sin(time+i));});
          if(item.type==='resources') {const forest=Math.max(0,Math.min(100,Number(p.forest??70)));item.forestParts.forEach(m=>{m.visible=forest>2;m.scale.y=(.35+forest/100*.65)*(m.userData.baseScaleY||1);});const pollution=Math.max(0,Math.min(100,Number(p.factories??20)));item.smoke.forEach((m,i)=>{m.visible=pollution>i*12;m.position.y=.15+((time*.28+i*.19)%1.25);});}
          if(item.type==='pathogen') item.object.position.x=item.base.x+Math.sin(time*1.4)*.42;
          if(item.type==='wheel') item.object.rotation.y+=.07;
          if(item.type==='car') {const u=Number(p.u)||0,a=Number(p.a)||0;const d=Math.max(-2.8,Math.min(2.8,.035*u*time+.004*a*time*time));item.object.position.x=d;item.marker.position.x=d;}
          if(item.type==='force') {const f=Number(p.F??40),mu=Number(p.mu??.3),m=Number(p.m??5);item.object.position.x=Math.sin(time*.5)*Math.min(.35,f/(m*100));item.applied.setLength(.7+f/55,.25,.14);item.friction.setLength(.35+mu*1.1,.2,.12);}
          if(item.type==='air') {const freq=Number(p.freq)||3,amp=Number(p.amp)||5;item.object.position.x=item.base.x+Math.sin(time*freq+item.phase)*amp*.018;item.object.visible=Number(p.air)!==0;}
          if(item.type==='matter') {
            const temp=Number(p.temp??25),state=temp<0?'solid':temp>100?'gas':'liquid';
            item.particles.forEach((q,i)=>{const target=state==='solid'?q.solid:state==='gas'?q.gas:q.liquid;const jitter=state==='solid'?.025:state==='liquid'?.06:.15;q.object.position.set(q.object.position.x+(target[0]-q.object.position.x)*.08+Math.sin(time*2+q.phase)*jitter*.025,q.object.position.y+(target[1]-q.object.position.y)*.08+Math.cos(time*1.7+q.phase)*jitter*.025,q.object.position.z+(target[2]-q.object.position.z)*.08);});
          }
          if(item.type==='molecules') {const h=Math.max(0,Math.min(12,Number(p.H??6))),o=Math.max(0,Math.min(6,Number(p.O??3))),count=Math.min(4,Math.floor(h/2),o);item.molecules.forEach((m,i)=>{m.group.visible=i<count;});}
          if(item.type==='atom') {
            const pr=Math.max(1,Math.min(10,Number(p.p??6))),ne=Math.max(0,Math.min(12,Number(p.n??6))),el=Math.max(0,Math.min(10,Number(p.e??6)));
            item.nucleons.forEach((m,i)=>{m.visible=i<pr+ne;m.material.color.set(i<pr?'#ed6c5d':'#9ba8bb');});
            item.electrons.forEach((m,i)=>{m.visible=i<el;const shell=i<2?1.15:2.0,idx=i<2?i:i-2,count=i<2?Math.max(1,Math.min(2,el)):Math.max(1,el-2),a=idx*Math.PI*2/count+time*(i<2?1.05:-.72);m.position.set(Math.cos(a)*shell,Math.sin(a)*shell*.72,Math.sin(a*1.4)*.12);});
          }
          if(item.type==='geometry') {const scale=.65+(Number(p.size??3)*.12);item.objects.forEach((m,i)=>{m.rotation.y+=.003*(i+1);m.scale.copy(m.userData.baseScale).multiplyScalar(scale);});}
          if(item.type==='coordinates') {const x=Math.max(-3,Math.min(3,Number(p.x??2))),y=Math.max(-3,Math.min(3,Number(p.y??2)));item.point.position.set(x*.65,y*.65-.15,.1);if(item.lastX!==x||item.lastY!==y){item.line.geometry.dispose();const path=new T.CatmullRomCurve3([new T.Vector3(0,-.15,.05),new T.Vector3(x*.65,y*.65-.15,.05)]);item.line.geometry=new T.TubeGeometry(path,16,.025,8,false);item.lastX=x;item.lastY=y;}}
        });
        if(mitochondrionDetail&&detailMode)mitochondrionDetail.rotation.y=Math.sin(time*.18)*.08;
        if(genericDetailMode)genericDetailRoot.rotation.y=Math.sin(time*.12)*.035;
        const rect=renderer.domElement.getBoundingClientRect();
        labelTargets.forEach(({obj,tag,detail})=>{
          const active=detail?detailMode:!detailMode;
          if(!active||!obj.visible||(detail&&mitochondrionDetail&&!mitochondrionDetail.visible)){tag.style.display='none';return;}
          obj.getWorldPosition(projected);projected.project(camera);
          const x=(projected.x*.5+.5)*rect.width,y=(-projected.y*.5+.5)*rect.height;
          const visible=projected.z>-1&&projected.z<1&&x>8&&x<rect.width-8&&y>8&&y<rect.height-8;
          tag.style.display=visible?'block':'none';if(visible){tag.style.left=x+'px';tag.style.top=y+'px';}
        });
        renderer.render(scene,camera);raf=requestAnimationFrame(update);
      };
      update();
      resizeHandler=()=>{if(!host.isConnected)return;const w=Math.max(320,host.clientWidth||720);renderer.setSize(w,440);camera.aspect=w/440;camera.updateProjectionMatrix();};
      window.addEventListener('resize',resizeHandler);
      return {
        parts, openInside, closeInside,
        destroy(){cancelAnimationFrame(raf);window.removeEventListener('resize',resizeHandler);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});labelLayer.remove();detailToolbar.remove();renderer.dispose();renderer.domElement.remove();}
      };
    } catch(err) {
      console.error('ConceptLab 3D scene failed:',err);
      if(renderer){renderer.dispose();if(renderer.domElement?.parentNode)renderer.domElement.remove();}
      return null;
    }
  }
  function renderLesson(t) {
    let step = 0, params = {}, S = {};
    const defs = t.params || {};
    Object.keys(defs).forEach(k => params[k] = defs[k].value);
    const canvas = el('canvas', { width: 700, height: 400 });
    const ctx = canvas.getContext('2d');
    const threeHost = el('div', { class: 'three-stage' });
    function resetSim() { S = {}; if (!threeScene) t.init(S, params, canvas); }
    const partInfo = el('section', { class: 'part-info panel' }, [el('h3', {}, ['Explore the 3D model']), el('p', {}, ['Drag to rotate · scroll to zoom · click a structure · choose Explore inside. Some models use labelled educational schematics where a verified detailed asset is not yet available.'])]);
    const partTitle = el('h3', {}, ['Select a component']);
    const partDetail = el('p', {}, ['Choose a label or click a component in the model.']);
    const inspectInside = el('button', { class:'inspect-inside', style:'display:none', onclick:()=>threeScene?.openInside(selectedPart?.name) }, ['Zoom into this part']);
    let selectedPart = null;
    partInfo.append(partTitle, partDetail, inspectInside);
    const showPart = part => { selectedPart=part;partTitle.textContent = part.name; partDetail.textContent = part.detail;inspectInside.style.display='inline-block';inspectInside.textContent='Explore inside / break down in 3D'; };
    const threeScene = mount3D(threeHost, t.id, () => params, showPart);
    if (!threeScene) resetSim();
    const labelBar = el('div', { class: 'part-labels', 'aria-label': '3D model component labels' });
    const uniqueParts = new Map();
    (threeScene?.parts || []).forEach(part => { if (!part.detailOnly && !uniqueParts.has(part.name)) uniqueParts.set(part.name, part); });
    uniqueParts.forEach(part => labelBar.appendChild(el('button', { class: 'part-label', onclick: () => showPart(part) }, [part.name])));
    if (threeScene) canvas.style.display = 'none';
    else { threeHost.style.display = 'none'; partTitle.textContent = '3D view unavailable'; partDetail.textContent = 'The lesson is showing its 2D fallback. Check your internet connection, WebGL support and browser hardware acceleration to load the 3D model.'; }
    const narration = el('p', { class: 'big' }, [t.steps[0]]);
    const stepBar = el('div', { class: 'bar' });
    const prevBtn = el('button', { onclick: () => { step = Math.max(0, step - 1); refresh(); } }, ['◀ Back']);
    const nextBtn = el('button', { onclick: () => { step = Math.min(t.steps.length - 1, step + 1); refresh(); } }, ['Next ▶']);
    stepBar.append(prevBtn, el('span', {}, ['Step ' + (step + 1) + ' of ' + t.steps.length]), nextBtn);

    function refresh() {
      narration.textContent = t.steps[step];
      stepBar.children[1].textContent = 'Step ' + (step + 1) + ' of ' + t.steps.length;
      prevBtn.disabled = step === 0; nextBtn.disabled = step === t.steps.length - 1;
    }
    refresh();

    const sliderWrap = el('div', { class: 'panel' }, [el('h3', {}, ['Change a value'])]);
    const sliderEls = {};
    Object.keys(defs).forEach(k => {
      const d = defs[k];
      const lab = el('label', {}, [d.label + ': ', el('span', { id: 'v-' + k }, [String(d.value)])]);
      const inp = el('input', {
        type: 'range', min: d.min, max: d.max, step: d.step, value: d.value,
        oninput: (e) => { params[k] = parseFloat(e.target.value); document.getElementById('v-' + k).textContent = e.target.value; if (d.reset) resetSim(); }
      });
      lab.appendChild(inp);
      sliderEls[k] = inp;
      sliderWrap.appendChild(lab);
    });

    const wiWrap = el('div', { class: 'panel' }, [el('h3', {}, ['What if...?'])]);
    const wiBar = el('div', { class: 'wi' });
    const wiResult = el('p', { class: 'result' });
    (t.whatif || []).forEach(w => {
      wiBar.appendChild(el('button', {
        onclick: () => {
          Object.keys(w.set).forEach(k => { params[k] = w.set[k]; if (sliderEls[k]) { sliderEls[k].value = w.set[k]; document.getElementById('v-' + k).textContent = w.set[k]; } });
          resetSim(); wiResult.textContent = w.result;
        }
      }, [w.label]));
    });
    wiBar.appendChild(el('button', { onclick: () => { Object.keys(defs).forEach(k => { params[k] = defs[k].value; if (sliderEls[k]) { sliderEls[k].value = defs[k].value; document.getElementById('v-' + k).textContent = defs[k].value; } }); resetSim(); wiResult.textContent = ''; } }, ['Restart']));
    wiWrap.append(wiBar, wiResult);

    const teacher = el('section', { class: 'teacher panel' });
    const teacherTitle = el('h2', {}, ['Ask your AI teacher']);
    const teacherIntro = el('p', {}, ['Ask questions about this lesson. The AI teacher uses the lesson notes to explain ideas step by step.']);
    const teacherMessages = el('div', { class: 'teacher-messages', 'aria-live': 'polite' });
    teacherMessages.appendChild(el('div', { class: 'teacher-msg bot' }, ['Hello! Ask me about this topic, a 3D component or an experiment.']));
    const teacherInput = el('input', { type: 'text', placeholder: 'Ask a question about this lesson…', class: 'teacher-question', autocomplete: 'off', required: true });
    const teacherForm = el('form', { class: 'teacher-chat' });
    const teacherSend = el('button', { type: 'submit' }, ['Ask teacher']);
    teacherForm.append(teacherInput, teacherSend);
    const teacherFoot = el('p', { class: 'teacher-foot' }, ['The AI teacher needs a working server and a Groq API key in the private .env file.']);
    teacherForm.addEventListener('submit', async event => {
      event.preventDefault();
      const question = teacherInput.value.trim();
      if (!question) return;
      const userMessage = el('div', { class: 'teacher-msg user' }, [question]);
      teacherMessages.appendChild(userMessage);
      teacherInput.value = '';
      const answer = el('div', { class: 'teacher-msg bot' }, ['Thinking…']);
      teacherMessages.appendChild(answer);
      teacherMessages.scrollTop = teacherMessages.scrollHeight;
      teacherSend.disabled = true;
      try {
        const response = await fetch('/api/teacher', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic: t.title, question, transcript: [...(t.steps || []), ...(t.summary || [])].join('\n') })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Teacher service is unavailable.');
        answer.textContent = data.answer;
      } catch (error) {
        answer.textContent = 'I could not reach the AI teacher: ' + error.message + ' Check that the server is running and GROQ_API_KEY is set in .env.';
      } finally {
        teacherSend.disabled = false;
        teacherInput.focus();
        teacherMessages.scrollTop = teacherMessages.scrollHeight;
      }
    });
    teacher.append(teacherTitle, teacherIntro, teacherMessages, teacherForm, teacherFoot);

    app.append(
      backLink(t),
      el('h1', { class: subjClass(t.subject) }, [t.title]),
      threeHost,
      labelBar,
      partInfo,
      canvas,
      narration,
      stepBar,
      sliderWrap,
      wiWrap,
      teacher,
      el('p', {}, [el('a', { href: '#/quiz/' + t.id }, ['Take the ' + t.quiz.length + '-question quiz →'])])
    );

    let last = performance.now(), raf = null;
    function loop(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      t.draw(ctx, canvas.width, canvas.height, now / 1000, params, step, S, dt);
      raf = requestAnimationFrame(loop);
    }
    if (!threeScene) raf = requestAnimationFrame(loop);
    const stop = () => { if (raf !== null) cancelAnimationFrame(raf); if (threeScene) threeScene.destroy(); };
    window.addEventListener('hashchange', stop, { once: true });
  }

  function renderQuiz(t) {
    const qs = t.quiz;
    let i = 0, score = 0, answered = false;
    const qBox = el('div', { class: 'panel' });
    function paint() {
      answered = false;
      qBox.innerHTML = '';
      const q = qs[i];
      qBox.append(el('h3', {}, ['Question ' + (i + 1) + ' of ' + qs.length]), el('p', {}, [q.q]));
      const opts = el('div', { class: 'opts' });
      q.o.forEach((text, idx) => {
        opts.appendChild(el('button', {
          onclick: (e) => {
            if (answered) return; answered = true;
            const correct = idx === q.a;
            if (correct) score++;
            [...opts.children].forEach((b, bi) => { const cls = bi === q.a ? 'good' : (bi === idx ? 'bad' : ''); if (cls) b.classList.add(cls); });
            fb.textContent = (correct ? 'Correct. ' : 'Not quite. ') + q.w;
            nextBtn.style.display = 'inline-block';
          }
        }, [text]));
      });
      const fb = el('p', { class: 'result' });
      const nextBtn = el('button', { style: 'display:none', onclick: () => { i++; if (i < qs.length) paint(); else finish(); } }, [i === qs.length - 1 ? 'See results' : 'Next question']);
      qBox.append(opts, fb, nextBtn);
    }
    function finish() {
      markDone(t.id, score, qs.length);
      qBox.innerHTML = '';
      qBox.append(
        el('h3', {}, ['Quiz complete']),
        el('p', { class: 'big' }, ['Score: ' + score + ' / ' + qs.length]),
        el('p', {}, [el('a', { href: '#/summary/' + t.id }, ['View the revision summary →'])])
      );
    }
    app.append(backLink(t), el('h1', { class: subjClass(t.subject) }, [t.title + ': Quiz']), qBox);
    paint();
  }

  function renderSummary(t) {
    const list = el('ul', {}, t.summary.map(s => el('li', {}, [s])));
    app.append(
      backLink(t),
      el('h1', { class: subjClass(t.subject) }, [t.title + ': Revision Summary']),
      el('div', { class: 'panel' }, [list]),
      el('p', {}, [el('a', { href: '#/lesson/' + t.id }, ['↺ Replay the lesson'])])
    );
  }

  authRequest('me').then(result => { currentUser = result.user; })
    .catch(() => { currentUser = null; })
    .finally(() => { authReady = true; route(); });
})();