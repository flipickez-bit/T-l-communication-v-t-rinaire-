// Test de bout en bout du prototype Aster (Playwright).
// Lancer : python3 -m http.server 8765 à la racine, puis node tests/aster-e2e.js
const { chromium, devices } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/concepts/03-aster/index.html';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; } else { fail++; console.log('ÉCHEC : ' + m); } };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL, { waitUntil: 'networkidle' });
  const scr = () => p.evaluate(() => document.getElementById('app').dataset.screen);
  const step = () => p.evaluate(() => [...document.querySelectorAll('[data-step]')].findIndex(s => s.classList.contains('is-current')));
  const vis = sel => p.locator(sel).first().isVisible();
  const txt = sel => p.locator(sel).first().innerText();
  const tap = async sel => { await p.locator(sel).first().click(); await p.waitForTimeout(250); };
  const go = async s => { await p.evaluate(s => window.showScreen(s, true), s); await p.waitForTimeout(200); };

  // 1. sélecteur d'animal
  await tap('.petpill');
  ok(await vis('#petsheet .pn'), 'la pastille animal ouvre la feuille de choix');
  ok(await scr() === 'accueil', 'la pastille animal reste sur l’accueil');
  await tap('#petsheet [data-setpet="pistache"]');
  ok(!(await vis('#petsheet .pn')), 'la feuille se ferme après choix');
  ok((await txt('.petpill')).includes('Pistache'), 'pastille = Pistache');
  ok((await txt('.screen[data-screen="accueil"] .greet:visible')).includes('Pistache va bien'), 'accueil adapté à Pistache');
  ok((await txt('.dock a[data-tab="animal"]')).includes('Pistache'), 'libellé du dock = Pistache');
  await tap('.dock a[data-tab="animal"]');
  ok(await scr() === 'animal' && (await txt('.screen[data-screen="animal"] .aname:visible h1')) === 'Pistache', 'dossier de Pistache affiché');
  await tap('.screen[data-screen="animal"] [data-setpet="nuage"]');
  ok((await txt('.screen[data-screen="animal"] .aname:visible h1')) === 'Nuage', 'bascule Nuage dans le dossier');
  ok((await txt('.petpill')).includes('Nuage'), 'pastille synchronisée');
  await go('accueil'); await tap('.petpill'); await tap('#petsheet .srow.link');
  ok(await scr() === 'animal', '« Voir le dossier » mène au dossier');

  // 2. accueil
  await go('accueil'); await tap('.topbar .ib'); ok(await scr() === 'messages', 'cloche → messages');
  await go('accueil'); await tap('.screen[data-screen="accueil"] .status:visible h2'); ok(await scr() === 'messages', 'carte suivi → messages');
  await go('accueil'); await tap('.screen[data-screen="accueil"] .status:visible .metrics > div:nth-child(3)'); ok(await scr() === 'rendezvous', 'métrique RDV → agenda');
  await go('accueil'); await tap('.ask .in'); ok(await scr() === 'question' && await step() === 0, 'champ question → assistant étape 1');
  await go('accueil'); await tap('.sugg button:nth-child(2)'); ok(await scr() === 'question' && (await txt('.topics .is-sel')) === 'Mobilité', 'suggestion Boiterie → thème Mobilité');
  await go('accueil'); await tap('.livecard'); ok(await scr() === 'veterinaires' && await p.locator('.vlist .vrow:visible').count() === 2, 'carte « en ligne » → liste filtrée (2)');
  await go('accueil'); await tap('.card.next'); ok(await scr() === 'rendezvous', 'carte RDV → agenda');

  // 3. vétérinaires : chaque ligne ouvre le bon profil
  await go('veterinaires'); await tap('[data-filter="all"]');
  for (const [id, name] of [['morel','Dr Claire Morel'],['benali','Dr Sarah Benali'],['fabre','Dr Julien Fabre'],['lefevre','Dr Thomas Lefèvre']]) {
    await go('veterinaires'); await tap(`.vrow[data-vet="${id}"]`);
    ok(await scr() === 'profil' && (await txt('.pid h1')) === name, 'ligne ' + id + ' → profil ' + name);
    if (id === 'lefevre') ok((await txt('.float:visible .btn.p')).includes('Appeler'), 'urgences : action principale = appeler');
    else ok((await txt('.float:visible .btn.p')).includes(name.split(' ').pop()), 'bouton Écrire nommé pour ' + id);
    await tap('.ptop [data-back]'); ok(await scr() === 'veterinaires', 'retour profil → liste (' + id + ')');
  }
  await tap('.mpin[data-vet="benali"]'); ok((await txt('.pid h1')) === 'Dr Sarah Benali', 'épingle carte → bon profil');
  await go('veterinaires');
  const count = () => p.locator('.vlist .vrow:visible').count();
  await tap('[data-filter="cats"]'); ok(await count() === 3, 'filtre Chats = 3');
  await tap('[data-filter="urgent"]'); ok(await count() === 1, 'filtre Urgences = 1');
  await tap('[data-filter="all"]'); await p.fill('.srchin', 'fabre'); await p.waitForTimeout(150); ok(await count() === 1, 'recherche « fabre » = 1');
  await p.fill('.srchin', 'zzz'); await p.waitForTimeout(150); ok(await vis('.empty'), 'recherche vide → message');
  await tap('[data-reset-filters]'); ok(await count() === 4, '« Tout afficher » réinitialise');
  await tap('.over .ib'); ok(await vis('#filtres .pn'), 'bouton filtres ouvre la feuille');
  await tap('#filtres [data-km="1"]'); await tap('[data-apply-filters]'); ok(await count() === 1 && !(await vis('#filtres .pn')), 'filtre 1 km = 1, feuille fermée');
  await tap('.over .ib'); await tap('#filtres [data-km="3"]'); await tap('[data-apply-filters]');

  // 4. parcours complet de l'assistant depuis le profil de Dr Benali
  await go('veterinaires'); await tap('.vrow[data-vet="benali"]'); await tap('.float:visible .btn.p');
  ok(await scr() === 'question' && await step() === 0, 'Écrire → assistant');
  await tap('[data-setdraft="nuage"]'); ok(await step() === 1, 'choix animal → étape suivante');
  ok((await txt('[data-step].is-current .as-q')).includes('Nuage'), 'titre avec le nom');
  await tap('[data-step].is-current [data-prev]'); ok(await step() === 0, 'bouton retour');
  await tap('[data-setdraft="nuage"]');
  await tap('[data-step].is-current [data-next]'); ok(await step() === 2, 'étape reformulation');
  await tap('[data-step].is-current .as-facts span:first-child'); ok(!(await p.locator('.as-facts span:first-child').getAttribute('class')).includes('is-sel'), 'retirer une information');
  await tap('[data-step].is-current [data-next]'); ok(await step() === 3, 'étape sécurité');
  await tap('[data-step].is-current .as-flags button:first-child'); ok(await step() === 9, 'signe d’urgence → écran urgence');
  await tap('[data-step].is-current [data-goto="3"]'); ok(await step() === 3, '« Je me suis trompé » → sécurité');
  await tap('[data-step].is-current .as-none'); ok(await step() === 4, 'aucun signe → question 1');
  await tap('[data-step].is-current .as-opts button:nth-child(2)'); ok(await step() === 5, 'réponse → question 2');
  await tap('[data-step].is-current .as-grid button:nth-child(2)'); ok(await step() === 6, 'réponse → question 3');
  await tap('[data-step].is-current .as-yn button:first-child'); ok(await step() === 7, 'oui → médias');
  await tap('[data-step].is-current .mt[data-kind="photo"] .as-x'); ok(await p.locator('.as-media .mt').count() === 1, 'suppression photo');
  ok((await txt('[data-mediafiles]')) === '1 fichier', 'compteur médias');
  await p.setInputFiles('.mediain', { name: 'oreille.png', mimeType: 'image/png', buffer: Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000D4944415478DA63F8CFC0F01F0005000201A5F1A6AF0000000049454E44AE426082', 'hex') });
  await p.waitForTimeout(200); ok(await p.locator('.as-media .mt').count() === 2, 'ajout réel d’une photo');
  await tap('[data-step].is-current [data-next]'); ok(await step() === 8, 'synthèse');
  ok((await txt('[data-mediacount]')) === '1 photo, 1 vidéo', 'synthèse : médias à jour');
  ok((await txt('.as-to b')).includes('Dr Sarah Benali'), 'synthèse : destinataire = Dr Benali');
  await tap('.as-to .ch'); ok(await vis('#pickvet .pn'), '« Changer » ouvre le choix du vétérinaire');
  await tap('#pickvet [data-pickvet="morel"]'); ok((await txt('.as-to b')).includes('Dr Claire Morel'), 'changement de destinataire');
  await tap('.as-to .ch'); await tap('#pickvet [data-pickvet="benali"]');
  const sendBtn = p.locator('[data-step].is-current [data-send-request]');
  ok(await sendBtn.evaluate(e => getComputedStyle(e).pointerEvents) === 'none', 'Envoyer bloqué sans relecture');
  await tap('.as-ok'); ok(await sendBtn.evaluate(e => getComputedStyle(e).pointerEvents) !== 'none', 'Envoyer actif après relecture');
  await sendBtn.click(); await p.waitForTimeout(300);
  ok(await scr() === 'messages' && (await txt('.chead b')) === 'Dr Sarah Benali', 'envoi → conversation avec Dr Benali');
  await tap('.chead [data-vet-from]'); ok(await scr() === 'profil' && (await txt('.pid h1')) === 'Dr Sarah Benali', 'info → profil du bon vétérinaire');
  await go('messages');
  await tap('[data-confirm-offer]'); ok(await vis('.okstate'), 'confirmation du créneau');
  await tap('.okstate button'); ok(await scr() === 'rendezvous' && (await txt('[data-dayevt]')).includes('Dr Benali'), 'agenda mis à jour avec Dr Benali');

  // 5. messagerie
  await go('messages'); await p.fill('.msgin', 'Merci beaucoup'); await tap('.sendbtn');
  ok((await p.locator('.msgs .bub.me').last().innerText()) === 'Merci beaucoup', 'envoi d’un message');
  await p.waitForTimeout(2300); ok((await p.locator('.msgs .bub.vt').last().innerText()).startsWith('Bien reçu'), 'réponse simulée');
  await tap('.sumcard .more'); ok(await scr() === 'question' && await step() === 8, '« Voir la synthèse » → synthèse');

  // 6. agenda
  await go('rendezvous'); await tap('.strip [data-day="14"]'); ok(await vis('[data-daynone]') && !(await vis('[data-dayevt]')), 'jour sans RDV');
  await tap('.strip [data-day="17"]'); ok(await vis('[data-dayevt]'), 'jour avec RDV');
  await tap('.ah .ib'); ok(await scr() === 'veterinaires', '+ agenda → vétérinaires');
  await go('rendezvous'); await tap('[data-daydetail] [data-open="book"]'); ok(await vis('#book .pn'), 'Déplacer ouvre la réservation');
  await p.locator('#book .bd').click({ position: { x: 100, y: 60 } }); await p.waitForTimeout(250); ok(!(await vis('#book .pn')), 'toucher le fond ferme la feuille');

  // 7. réservation depuis un profil
  await go('veterinaires'); await tap('.vrow[data-vet="fabre"]'); await tap('.float:visible .btn.g');
  ok((await txt('#book h3')).includes('Dr Julien Fabre'), 'réservation avec le bon vétérinaire');
  ok(await p.locator('#book .bslots span').count() === 4, 'créneaux du vétérinaire');
  await tap('#book .bslots span:nth-child(3)'); await tap('#book [data-book-confirm]');
  ok(await scr() === 'rendezvous' && (await txt('.booked .card')).includes('Jeu. 17 · 16:00'), 'demande ajoutée à l’agenda');

  // 8. dock
  for (const t of ['accueil','veterinaires','rendezvous','animal']) { await tap(`.dock a[data-tab="${t}"]`); ok(await scr() === t, 'dock → ' + t); }
  await tap('.dock a.plus'); ok(await scr() === 'question' && await step() === 0, 'dock + → assistant réinitialisé');
  await tap('.as-top [data-back]'); ok(await scr() !== 'question', 'quitter l’assistant');

  console.log(`${pass} vérifications réussies, ${fail} échec(s)`); console.log(errs.length ? 'ERREURS JS :\n' + errs.join('\n') : 'aucune erreur JS');
  await b.close();
})();
