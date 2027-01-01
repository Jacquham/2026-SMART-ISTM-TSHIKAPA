import { construireEnteteInstitutionnel } from './enteteInstitutionnel';

/** Compatibilité avec les documents qui utilisent encore l'ancien nom du helper. */
export function enteteInstitutionnelleHtml(titre: string, service = ''): string {
  const logo = `${window.location.origin}${import.meta.env.BASE_URL}logo-istm-tshikapa.png`;
  return construireEnteteInstitutionnel(logo, service, titre);
}
