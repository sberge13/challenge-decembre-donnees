/* Challenge de décembre · la page du Google Site (réservé aux comptes Hireos), sur le modèle d'Infocom.
 * Le classement est calculé en Python (challenge_decembre.py) · ce script ne fait qu'afficher.
 * data.json (dépôt public) porte des chiffres et des jetons ⟦p:id⟧ ⟦i:id⟧, jamais un prénom ·
 * les prénoms et les photos vivent dans le bloc <script id="data"> collé dans le Google Site. */
const D = JSON.parse(document.getElementById('data').textContent);
if (D.mode === 'embarque') {   // dans le Google Site : toujours clair, fond blanc comme la page qui l'entoure
  document.documentElement.setAttribute('data-theme', 'light');
  document.documentElement.style.setProperty('--bg', '#ffffff');
}
const P = D.prenoms || {}, PH = D.photos || {};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const heureParis = d => new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit'}).format(d).replace(':', 'h');
let FIN = new Date('2026-12-18T18:00:00+01:00');
let avant = null;   // points de la lecture précédente, pour fêter chaque point marqué
let avantProvisoire = true;

function remplir(corps) {   // même règle que remplir() en Python
  return corps
    .replace(/⟦i:(\w+)⟧/g, (_, u) => PH[u] ? '<img src="' + esc(PH[u]) + '" alt="">' : esc((P[u] || '?').charAt(0)))
    .replace(/⟦p:(\w+)⟧/g, (_, u) => esc(P[u] || '?'));
}

function rebours() {
  const el = document.getElementById('decompte'); if (!el) return;
  const s = Math.max(0, Math.floor((FIN - new Date()) / 1000));
  if (!s) { el.innerHTML = '<div class="bloc"><b>Terminé</b><span>résultat à 18h</span></div>'; return; }
  const b = (v, l) => '<div class="bloc"><b>' + String(v).padStart(2, '0') + '</b><span>' + l + '</span></div>';
  el.innerHTML = b(Math.floor(s / 86400), 'jours') + b(Math.floor(s % 86400 / 3600), 'heures') + b(Math.floor(s % 3600 / 60), 'min') + b(s % 60, 'sec');
}

function etat(classe, texte) {
  const e = document.getElementById('direct'); if (!e) return;
  e.className = 'direct' + (classe ? ' ' + classe : '');
  e.querySelector('span:last-child').textContent = texte;
}

function feter(gagnants) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const t = document.createElement('div');
  t.className = 'fete';
  t.textContent = '🎉 ' + gagnants.join(' · ');
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 4000);
  const cols = ['#7A4FA0', '#C0392B', '#0A7D8C', '#B7791F', '#2F6FB5', '#0A7D3C'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('span');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = cols[i % cols.length];
    document.body.appendChild(c);
    c.animate([{transform: 'translateY(-20px) rotate(0)', opacity: 1},
      {transform: 'translateY(' + (60 + Math.random() * 40) + 'vh) rotate(' + (Math.random() * 720 - 360) + 'deg)', opacity: 0}],
      {duration: 1800 + Math.random() * 1400, easing: 'cubic-bezier(.2,.6,.4,1)'}).onfinish = () => c.remove();
  }
}

async function charger() {
  const r = await fetch((D.donnees_url || 'data.json') + '?t=' + Date.now(), {cache: 'no-store'});
  if (!r.ok) throw new Error('http ' + r.status);
  const d = await r.json();
  if (d.fin) FIN = new Date(d.fin);
  document.getElementById('challenge').innerHTML = remplir(d.corps);
  rebours();
  // jamais de fête autour d'un classement provisoire · « +20 » au retour de Pipedrive n'est pas un point marqué
  if (avant && !avantProvisoire && !d.provisoire) {
    const gagnants = Object.entries(d.points || {}).filter(([u, n]) => n > (avant[u] || 0))
      .map(([u, n]) => '+' + (n - (avant[u] || 0)) + ' ' + (P[u] || '?'));
    if (gagnants.length) feter(gagnants);
  }
  avant = d.points || {};
  avantProvisoire = !!d.provisoire;
  // le job réécrit data.json toutes les 15 min, jours ouvrés 8h-19h · au-delà de 45 min sans lecture, on le dit
  const age = (Date.now() - new Date(d.genere)) / 6e4;
  const maintenant = new Date();
  // fr-FR rend « 17 h », pas « 17 » · Number() donnait NaN et la page ne disait jamais « en retard »
  const h = parseInt(new Intl.DateTimeFormat('fr-FR', {timeZone: 'Europe/Paris', hour: '2-digit', hour12: false}).format(maintenant), 10);
  const ouvre = [1, 2, 3, 4, 5].includes(maintenant.getDay());
  const ageReleve = d.releve ? (Date.now() - new Date(d.releve)) / 6e4 : 0;
  const surveille = ouvre && h >= 9 && h < 20 && maintenant < FIN;
  if (age > 45 && surveille) etat('retard', 'Mise à jour en retard · dernière à ' + heureParis(new Date(d.genere)));
  else if (ageReleve > 45 && surveille) etat('retard', 'Relevé téléphonique en retard · dernier à ' + heureParis(new Date(d.releve)) + ' · les conversations depuis arrivent au prochain');
  else etat('on', 'Mis à jour à ' + heureParis(new Date(d.genere)) + ' · relu toutes les 2 minutes');
}

etat('', 'Chargement…');
rebours(); setInterval(rebours, 1000);
const tour = () => charger().catch(() => etat('retard', 'Lecture impossible, nouvel essai dans 2 minutes'));
tour();
setInterval(() => { if (!document.hidden) tour(); }, 120000);
