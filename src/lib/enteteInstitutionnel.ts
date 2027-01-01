const echapperEntete = (texte: string): string =>
  texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** En-tête institutionnel commun aux documents officiels SMART-ISTM-T'PA. */
export function construireEnteteInstitutionnel(logo: string | null, sousTitre = '', titre = ''): string {
  return (
    `<header style="display:flex;align-items:center;justify-content:center;gap:12px;text-align:center;border-bottom:2px solid #1F3A6E;padding-bottom:8px;margin-bottom:14px">` +
    (logo ? `<img src="${echapperEntete(logo)}" alt="Logo ISTM-Tshikapa" style="width:68px;height:68px;object-fit:contain">` : '') +
    `<div style="flex:1">` +
    `<div style="font-weight:bold;font-size:12px;margin:2px 0">RÉPUBLIQUE DÉMOCRATIQUE DU CONGO</div>` +
    `<div style="font-size:10px;margin:2px 0">Ministère de l'Enseignement supérieur, universitaire, de la Recherche scientifique et de l'Innovation</div>` +
    `<div style="font-weight:bold;font-size:14px;color:#1F3A6E;margin:3px 0">INSTITUT SUPÉRIEUR DES TECHNIQUES MÉDICALES DE TSHIKAPA</div>` +
    `<div style="font-size:10px;font-weight:600">ISTM-TSHIKAPA · B.P. 18 – TSHIKAPA</div>` +
    (sousTitre ? `<div style="font-size:11px;font-weight:600;margin-top:5px">${echapperEntete(sousTitre)}</div>` : '') +
    (titre ? `<h1 style="font-size:18px;color:#1F3A6E;margin:10px 0 0">${echapperEntete(titre)}</h1>` : '') +
    `</div></header>`
  );
}
