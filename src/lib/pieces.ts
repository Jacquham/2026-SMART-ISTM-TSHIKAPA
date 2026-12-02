import { supabase } from './supabase';

const nettoyer = (nom: string): string =>
  nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(-80);

// Envoie tous les fichiers en même temps. Retourne un message d'erreur, ou null si tout est envoyé.
export async function televerserPieces(
  rapportId: string,
  fichiers: File[],
  description: string,
  userId: string | undefined,
): Promise<string | null> {
  const resultats = await Promise.all(
    fichiers.map(async (f): Promise<string | null> => {
      const chemin = `${rapportId}/${crypto.randomUUID()}-${nettoyer(f.name)}`;
      const { error } = await supabase.storage
        .from('pieces-rapports')
        .upload(chemin, f, { contentType: f.type || undefined });
      if (error) return `Envoi impossible pour « ${f.name} » (10 Mo maximum ; images, PDF, Word ou Excel).`;
      const { error: erreurLigne } = await supabase.from('rapport_pieces').insert({
        rapport_id: rapportId,
        chemin,
        nom_fichier: f.name,
        type_mime: f.type || null,
        taille: f.size,
        description: description.trim() || null,
        ajoute_par: userId,
      });
      return erreurLigne ? `Enregistrement impossible pour « ${f.name} ».` : null;
    }),
  );
  return resultats.find((r) => r !== null) ?? null;
        }
