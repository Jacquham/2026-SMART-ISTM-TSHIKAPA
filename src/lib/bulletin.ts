import { LIBELLE_RESULTAT, type LigneReleve } from '../components/notes/types';

export type Identite = {
  matricule: string;
  nom: string;
  prenom: string;
  sexe: string | null;
  date_naissance: string | null;
  lieu_naissance: string | null;
  section_nom: string;
  promotion: string | null;
  annee_academique: string | null;
};

const esc = (t: string): string =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const date = (d: string | null): string => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');
const nombre = (n: number): string =>
  Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function construire(id: Identite, lignes: LigneReleve[], logo: string | null): string {
  const groupes = new Map<string, LigneReleve[]>();
  lignes.forEach((l) => {
    const cle = `${l.annee_academique} – ${l.semestre}`;
    groupes.set(cle, [...(groupes.get(cle) ?? []), l]);
  });
  const creditsValides = lignes.filter((l) => l.resultat === 'valide').reduce((t, l) => t + (l.credits ?? 0), 0);
  const creditsTotal = lignes.reduce((t, l) => t + (l.credits ?? 0), 0);
  const ponderees = lignes.filter((l) => (l.credits ?? 0) > 0);
  const somme = ponderees.reduce((t, l) => t + Number(l.note) * (l.credits ?? 0), 0);
  const poids = ponderees.reduce((t, l) => t + (l.credits ?? 0), 0);
  const moyenne =
    poids > 0
      ? somme / poids
      : lignes.length > 0
        ? lignes.reduce((t, l) => t + Number(l.note), 0) / lignes.length
        : null;

  const tableaux = Array.from(groupes.entries())
    .map(
      ([titre, items]) =>
        `<h3>${esc(titre)}</h3><table class="t"><tr><th>Code</th><th>Intitulé du cours</th><th>Crédits</th><th>Note /20</th><th>Résultat</th></tr>` +
        items
          .map(
            (l) =>
              `<tr><td>${esc(l.code)}</td><td>${esc(l.intitule)}</td><td style="text-align:center">${l.credits ?? '—'}</td>` +
              `<td style="text-align:center">${nombre(l.note)}</td><td style="text-align:center">${LIBELLE_RESULTAT[l.resultat]}</td></tr>`,
          )
          .join('') +
        `</table>`,
    )
    .join('');

  const entete =
    `<div style="text-align:center">` +
    (logo ? `<img src="${esc(logo)}" style="height:70px" alt="">` : '') +
    `<p style="margin:2px 0;font-weight:bold">RÉPUBLIQUE DÉMOCRATIQUE DU CONGO</p>` +
    `<p style="margin:2px 0;font-size:12px">Ministère de l'Enseignement supérieur, universitaire, de la Recherche scientifique et de l'Innovation</p>` +
    `<p style="margin:2px 0;font-weight:bold;font-size:15px">INSTITUT SUPÉRIEUR DES TECHNIQUES MÉDICALES DE TSHIKAPA</p>` +
    `<p style="margin:2px 0">Secrétariat général académique</p>` +
    `<h2 style="margin:14px 0 4px;color:#1F3A6E">BULLETIN DE NOTES</h2></div>`;

  const identite =
    `<table class="t"><tr><td><b>Nom et prénom</b></td><td>${esc(`${id.nom} ${id.prenom}`)}</td>` +
    `<td><b>Matricule</b></td><td>${esc(id.matricule)}</td></tr>` +
    `<tr><td><b>Né(e) le</b></td><td>${date(id.date_naissance)} à ${esc(id.lieu_naissance ?? '—')}</td>` +
    `<td><b>Sexe</b></td><td>${id.sexe === 'M' ? 'Masculin' : id.sexe === 'F' ? 'Féminin' : '—'}</td></tr>` +
    `<tr><td><b>Section</b></td><td>${esc(id.section_nom)}</td>` +
    `<td><b>Promotion</b></td><td>${esc(id.promotion ?? '—')}</td></tr></table>`;

  const resume =
    `<p style="margin-top:12px"><b>Crédits validés :</b> ${creditsValides} / ${creditsTotal} &nbsp;&nbsp; ` +
    `<b>Moyenne pondérée :</b> ${moyenne === null ? '—' : `${nombre(moyenne)} / 20`}</p>`;

  const signatures =
    `<p style="margin-top:28px">Fait à Tshikapa, le ____ / ____ / ________</p>` +
    `<table style="width:100%;margin-top:10px"><tr>` +
    `<td style="width:34%;text-align:center"><b>Le Secrétaire général académique</b><br><br><br><br>Nom et signature</td>` +
    `<td style="width:32%;text-align:center"><div style="margin:0 auto;width:110px;height:110px;border:1px dashed #666;line-height:110px;color:#888;font-size:12px">Sceau</div></td>` +
    `<td style="width:34%;text-align:center"><b>Le Directeur général</b><br><br><br><br>Nom et signature</td></tr></table>`;

  const pied =
    `<p style="margin-top:24px;font-size:11px;color:#555">Ce bulletin n'est valable qu'avec la signature et le sceau de l'Institution. ` +
    `Seules les notes validées par le jury y figurent.</p>`;

  return (
    `<!doctype html><html lang="fr" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">` +
    `<head><meta charset="utf-8"><title>Bulletin ${esc(id.matricule)}</title><style>` +
    `@page{size:A4;margin:16mm}body{font-family:Arial,sans-serif;font-size:13px;color:#111}` +
    `.t{border-collapse:collapse;width:100%;margin-top:6px}.t td,.t th{border:1px solid #666;padding:5px 7px}` +
    `.t th{background:#E6ECF5}h3{margin:14px 0 2px;font-size:14px;color:#1F3A6E}</style></head><body>` +
    entete +
    identite +
    (tableaux || `<p>Aucune note validée pour le moment.</p>`) +
    resume +
    signatures +
    pied +
    `</body></html>`
  );
}

// PDF : ouvre l'impression, puis choisir « Enregistrer au format PDF ».
export function imprimerBulletin(id: Identite, lignes: LigneReleve[]): void {
  const fenetre = window.open('', '_blank');
  if (!fenetre) return;
  const logo = `${window.location.origin}${import.meta.env.BASE_URL}icon-512.png`;
  fenetre.document.write(construire(id, lignes, logo));
  fenetre.document.close();
  fenetre.focus();
  window.setTimeout(() => fenetre.print(), 600);
}

// Word : fichier .doc que Word ouvre directement.
export function telechargerBulletinWord(id: Identite, lignes: LigneReleve[]): void {
  const blob = new Blob(['\ufeff', construire(id, lignes, null)], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = `bulletin-${id.matricule}.doc`;
  document.body.appendChild(lien);
  lien.click();
  document.body.removeChild(lien);
  URL.revokeObjectURL(url);
                                       }
