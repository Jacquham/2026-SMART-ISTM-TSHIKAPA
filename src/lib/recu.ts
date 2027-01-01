import {
  formatMontant,
  LIBELLE_MODE,
  LIBELLE_PAIEMENT,
  type FraisLigne,
  type Paiement,
} from '../components/finances/types';

const echapper = (texte: string): string =>
  texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function construireRecu(paiement: Paiement, frais: FraisLigne, etudiant: string, logo: string): string {
  const ligne = (titre: string, valeur: string) =>
    `<tr><td class="libelle">${echapper(titre)}</td><td class="valeur">${echapper(valeur)}</td></tr>`;
  const annule =
    paiement.statut === 'annule'
      ? '<p class="annule">PAIEMENT ANNULÉ</p>'
      : '';
  return (
    `<section class="recu">
      <header class="entete">
        <img class="logo" src="${echapper(logo)}" alt="Logo ISTM-Tshikapa">
        <div class="institution">
          <div class="pays">RÉPUBLIQUE DÉMOCRATIQUE DU CONGO</div>
          <div class="ministere">Enseignement supérieur, universitaire, recherche scientifique et innovation</div>
          <div class="nom-institut">INSTITUT SUPÉRIEUR DES TECHNIQUES MÉDICALES DE TSHIKAPA</div>
          <div class="sigle">ISTM-TSHIKAPA · B.P. 18 – TSHIKAPA</div>
        </div>
      </header>
      <div class="titre-ligne"><h2>REÇU DE PAIEMENT</h2><strong>N° ${echapper(paiement.reference_recu)}</strong></div>
      ${annule}
      <table class="details">
        ${ligne('Date', new Date(paiement.date_paiement).toLocaleDateString('fr-FR'))}
        ${ligne('Étudiant', etudiant)}
        ${ligne('Désignation', frais.designation)}
        ${ligne('Motif', frais.motif)}
        ${ligne('Année académique', frais.annee_academique)}
        ${ligne('Montant versé', formatMontant(paiement.montant, frais.devise))}
        ${ligne('Mode de paiement', LIBELLE_MODE[paiement.mode_paiement] ?? paiement.mode_paiement)}
        ${ligne('Statut', LIBELLE_PAIEMENT[paiement.statut] ?? paiement.statut)}
      </table>
      <footer class="bas-recu">
        <span>Caissier / Receveur</span>
        <span>Signature et cachet</span>
      </footer>
    </section>`
  );
}

export function imprimerRecu(paiement: Paiement, frais: FraisLigne, etudiant: string): void {
  const fenetre = window.open('', '_blank');
  if (!fenetre) return;

  const logo = `${window.location.origin}${import.meta.env.BASE_URL}icon-512.png`;
  const exemplaires = Array.from({ length: 4 }, () =>
    construireRecu(paiement, frais, etudiant, logo),
  ).join('');

  fenetre.document.write(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8">` +
      `<title>Reçu ${echapper(paiement.reference_recu)}</title>` +
      `<style>
        @page { size: A4 landscape; margin: 8mm; }
        * { box-sizing: border-box; }
        html, body { margin: 0; padding: 0; font-family: Arial, sans-serif; color: #172033; }
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .planche {
          width: 281mm;
          height: 194mm;
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          grid-template-rows: repeat(2, minmax(0, 1fr));
          gap: 4mm;
        }
        .recu {
          min-width: 0;
          min-height: 0;
          border: 1px dashed #8b95a5;
          padding: 5mm 6mm 4mm;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          break-inside: avoid;
        }
        .entete { display: flex; align-items: center; gap: 3mm; padding-bottom: 2mm; border-bottom: 1.5px solid #1f3a6e; }
        .logo { width: 17mm; height: 17mm; object-fit: contain; flex: 0 0 17mm; }
        .institution { flex: 1; text-align: center; line-height: 1.2; }
        .pays { font-size: 8pt; font-weight: 700; }
        .ministere { font-size: 6.5pt; margin-top: 1mm; }
        .nom-institut { font-size: 9pt; font-weight: 700; color: #1f3a6e; margin-top: 1mm; }
        .sigle { font-size: 7pt; font-weight: 600; margin-top: 1mm; }
        .titre-ligne { display: flex; justify-content: space-between; align-items: center; gap: 3mm; margin: 3mm 0 1mm; }
        .titre-ligne h2 { margin: 0; color: #1f3a6e; font-size: 11pt; letter-spacing: .4px; }
        .titre-ligne strong { font-size: 8pt; }
        .annule { color: #b00020; font-weight: 700; font-size: 8pt; margin: 0 0 1mm; }
        .details { width: 100%; border-collapse: collapse; font-size: 8pt; }
        .details td { padding: 1.1mm 1mm; border-bottom: 1px solid #e1e5eb; vertical-align: top; }
        .libelle { width: 37%; color: #536071; }
        .valeur { font-weight: 700; overflow-wrap: anywhere; }
        .bas-recu { display: flex; justify-content: space-between; margin-top: auto; padding-top: 4mm; font-size: 7pt; color: #39465a; }
        @media screen {
          body { background: #e9edf3; padding: 12px; }
          .planche { margin: 0 auto; background: white; box-shadow: 0 2px 14px #0002; }
        }
        @media print {
          html, body { width: 281mm; height: 194mm; }
          .planche { page-break-after: avoid; }
        }
      </style></head><body><main class="planche">` +
      exemplaires +
      `</main></body></html>`,
  );
  fenetre.document.close();
  fenetre.focus();
  window.setTimeout(() => fenetre.print(), 500);
}
