import { useState, type ChangeEvent, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_CATEGORIE, LIBELLE_ETAT, TAILLE_MAX, aujourdhui, mimeDe } from './types';

type Props = { onChange: () => void };

const BUCKET = 'pieces-patrimoine';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = {
  designation: '',
  categorie: 'mobilier',
  marque_modele: '',
  numero_serie: '',
  date_acquisition: '',
  valeur: '',
  devise: 'USD',
  etat: 'bon',
  lieu: '',
  affecte_a: '',
  observations: '',
};

export default function FormulaireBien({ onChange }: Props) {
  const { session } = useAuth();
  const [v, setV] = useState(VIDE);
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [description, setDescription] = useState('');
  const [cleFichier, setCleFichier] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });
  const choisir = (ev: ChangeEvent<HTMLInputElement>) => setFichiers(Array.from(ev.target.files ?? []));

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const valeur = v.valeur.trim() === '' ? null : Number(v.valeur.replace(',', '.'));
    if (valeur !== null && (!Number.isFinite(valeur) || valeur < 0)) {
      setErreur('La valeur doit être un nombre positif.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase
      .from('biens')
      .insert({
        designation: v.designation.trim(),
        categorie: v.categorie,
        marque_modele: v.marque_modele.trim() || null,
        numero_serie: v.numero_serie.trim() || null,
        date_acquisition: v.date_acquisition || null,
        valeur_acquisition: valeur,
        devise: valeur !== null ? v.devise : null,
        etat: v.etat,
        lieu: v.lieu.trim() || null,
        affecte_a: v.affecte_a.trim() || null,
        observations: v.observations.trim() || null,
        cree_par: session?.user.id,
      })
      .select('id, numero_inventaire')
      .single();
    if (error || !data) {
      setEnvoi(false);
      setErreur('Enregistrement refusé : réservé au secrétariat général administratif.');
      return;
    }
    let resultat = `Bien enregistré : ${String(data.numero_inventaire)}`;
    if (fichiers.length > 0) {
      let ok = 0;
      let ko = 0;
      for (let i = 0; i < fichiers.length; i += 1) {
        const f = fichiers[i];
        if (f.size > TAILLE_MAX) {
          ko += 1;
          continue;
        }
        const sur = f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const chemin = `${String(data.id)}/${Date.now()}-${i}-${sur}`;
        const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, f, { contentType: mimeDe(f) });
        if (errUp) {
          ko += 1;
          continue;
        }
        const { error: errIns } = await supabase.from('bien_pieces').insert({
          bien_id: data.id,
          chemin,
          nom_fichier: f.name,
          type_mime: mimeDe(f),
          taille: f.size,
          description: description.trim() || null,
          ajoute_par: session?.user.id,
        });
        if (errIns) ko += 1;
        else ok += 1;
      }
      resultat += `. ${ok} pièce(s) ajoutée(s)`;
      if (ko > 0) resultat += `, ${ko} refusée(s) (10 Mo maximum, formats image, PDF, Word ou Excel)`;
    }
    setEnvoi(false);
    setMessage(resultat);
    setV(VIDE);
    setFichiers([]);
    setDescription('');
    setCleFichier((k) => k + 1);
    onChange();
  };

  return (
    <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-navy-800">Enregistrer un bien</h2>
      <input aria-label="Désignation" placeholder="Désignation" required value={v.designation} onChange={(ev) => maj('designation', ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Catégorie" value={v.categorie} onChange={(ev) => maj('categorie', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_CATEGORIE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <select aria-label="État" value={v.etat} onChange={(ev) => maj('etat', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_ETAT).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Marque et modèle" placeholder="Marque et modèle" value={v.marque_modele} onChange={(ev) => maj('marque_modele', ev.target.value)} className={champ} />
        <input aria-label="Numéro de série" placeholder="Numéro de série" value={v.numero_serie} onChange={(ev) => maj('numero_serie', ev.target.value)} className={champ} />
      </div>
      <label className="block text-xs text-slate-600">
        Date d'acquisition
        <input type="date" max={aujourdhui()} value={v.date_acquisition} onChange={(ev) => maj('date_acquisition', ev.target.value)} className={`${champ} mt-1`} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <input aria-label="Valeur d'acquisition" inputMode="decimal" placeholder="Valeur d'acquisition" value={v.valeur} onChange={(ev) => maj('valeur', ev.target.value)} className={champ} />
        <select aria-label="Devise" value={v.devise} onChange={(ev) => maj('devise', ev.target.value)} className={champ}>
          <option value="USD">USD</option>
          <option value="CDF">CDF</option>
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Lieu" placeholder="Lieu (ex. Bureau du SGAD)" value={v.lieu} onChange={(ev) => maj('lieu', ev.target.value)} className={champ} />
        <input aria-label="Affecté à" placeholder="Affecté à (personne ou service)" value={v.affecte_a} onChange={(ev) => maj('affecte_a', ev.target.value)} className={champ} />
      </div>
      <textarea aria-label="Observations" placeholder="Observations (facultatif)" rows={2} value={v.observations} onChange={(ev) => maj('observations', ev.target.value)} className={champ} />

      <div className="space-y-2 rounded-lg border border-slate-200 p-3">
        <p className="text-sm font-semibold text-navy-800">Photos et factures (facultatif)</p>
        <input aria-label="Description des pièces" placeholder="Description (ex. facture d'achat)" value={description} onChange={(ev) => setDescription(ev.target.value)} className={champ} />
        <input
          key={cleFichier}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.doc,.docx,.xlsx"
          onChange={choisir}
          className="block w-full text-sm text-slate-700"
        />
        {fichiers.length > 0 && <p className="text-xs text-slate-500">{fichiers.length} fichier(s) choisi(s)</p>}
      </div>

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Enregistrer le bien'}
      </button>
    </form>
  );
    }
