  // Documents et archives : tout le personnel lit selon la confidentialité.
  // Le SGAD gère ; le DG autorise les destructions.
  const voitDocuments = roles.some((r) => r !== 'lecteur');

  // Fonction de gestion des styles des liens de navigation.
  const classeLien = (couleurActive: string, couleurRepos: string) =>
    ({ isActive }: { isActive: boolean }) =>
      `mt-2 flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold ${
        isActive ? couleurActive : couleurRepos
      }`;
