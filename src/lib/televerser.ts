import { supabase } from './supabase';

const nettoyer = (nom: string): string =>
  nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(-80);

type Parametres = {
  bucket: string;
  table: string;
  colonne: string;
  id: string;
  fichiers: File[];
  description: string;
  userId: string | undefined;
};

// Envoie tous les fichiers en même temps. Retourne un message d'erreur, ou null si tout est envoyé.
export async function televerserFichiers(p: Parametres): Promise<string | null> {
  const resultats = await Promise.all(
    p.fichiers.map(async (f): Promise<string | null> => {
      const chemin = `${p.id}/${crypto.randomUUID()}-${nettoyer(f.name)}`;
      const { error } = await supabase.storage
        .from(p.bucket)
        .upload(chemin, f, { contentType: f.type || undefined });
      if (error) return `Envoi impossible pour « ${f.name} » (10 Mo maximum ; images, PDF, Word ou Excel).`;
      const { error: erreurLigne } = await supabase.from(p.table).insert({
        [p.colonne]: p.id,
        chemin,
        nom_fichier: f.name,
        type_mime: f.type || null,
        taille: f.size,
        description: p.description.trim() || null,
        ajoute_par: p.userId,
      });
      return erreurLigne ? `Enregistrement impossible pour « ${f.name} ».` : null;
    }),
  );
  return resultats.find((r) => r !== null) ?? null;
          }
