const echapperEntete = (texte: string): string =>
  texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function enteteInstitutionnelleHtml(titre: string, service = ''): string {
  const logo = `${window.location.origin}${import.meta.env.BASE_URL}icon-512.png`;
  return `
    <header class="entete-institutionnelle">
      <img src="${logo}" alt="Logo ISTM-Tshikapa">
      <div class="entete-texte">
        <p class="pays">RÉPUBLIQUE DÉMOCRATIQUE DU CONGO</p>
        <p class="ministere">Enseignement supérieur, universitaire, recherche scientifique et innovation</p>
        <p class="institut">INSTITUT SUPÉRIEUR DES TECHNIQUES MÉDICALES DE TSHIKAPA</p>
        <p class="sigle">ISTM-TSHIKAPA · B.P. 18 – TSHIKAPA</p>
        ${service ? `<p class="service">${echapperEntete(service)}</p>` : ''}
        <h1>${echapperEntete(titre)}</h1>
      </div>
    </header>`;
}
