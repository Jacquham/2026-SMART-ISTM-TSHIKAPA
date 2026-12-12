import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_TYPE_PUB, messagePub, type Auteur, type Publication } from './types';

type Props = {
  onChange: () => void;
  existante?: Publication;
  auteursInitiaux?: Auteur[];
  onTermine?: () => void;
};

type Ligne = { cle: number; nom: string; enseignant_id: string };
type Ens = { id: string; nom: string | null; prenom: string | null };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FormulairePublication({ onChange, existante, auteursInitiaux, onTermine }: Props) {
  const [titre, setTitre] = useState(existante?.titre ?? '');
  const [type, setType] = useState(existante?.type_pub ?? 'article');
  const [revue, setRevue] = useState(existante?.revue ?? '');
  const [annee, setAnnee] = useState(existante?.annee ? String(existante.annee) : '');
  const [doi, setDoi] = useState(existante?.doi ?? '');
  const [url, setUrl] = useState(existante?.url ?? '');
  const [resume, setResume] = useState(existante?.resume ?? '');
  const [domaine, setDomaine] = useState(existante?.domaine ?? '');
  const [motsCles, setMotsCles] = useState(existante?.mots_cles ?? '');
  const [lignes, setLignes] = useState<Ligne[]>(() =>
    auteursInitiaux && auteursInitiaux.length > 0
      ? auteursInitiaux.map((a, i) => ({ cle: i + 1, nom: a.nom, enseignant_id: a.enseignant_id ?? '' }))
      : [{ cle: 1, nom: '', enseignant_id: '' }],
  );
  const [prochaine, setProchaine] = useState(100);
  const [ens, setEns] = useState<Ens[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    supabase
      .from('enseignants')
      .select('id, nom, prenom')
      .eq('actif', true)
      .order('nom')
      .then(({ data }) => setEns((data ?? []) as Ens[]));
  }, []);

  const majLigne = (cle: number, valeurs: Partial<Ligne>) =>
    setLignes(lignes.map((l) => (l.cle === cle ? { ...l, ...valeurs } : l)));

  const choisirEns = (cle: number, id: string) => {
    const e = ens.find((x) => x.id === id);
    const nom = e ? [e.prenom, e.nom].filter(Boolean).join(' ') : '';
    majLigne(cle, e ? { enseignant_id: id, nom } : { enseignant_id: '' });
  };

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const auteurs = lignes
      .filter((l) => l.nom.trim() !== '')
      .map((l) => ({ nom: l.nom.trim(), enseignant_id: l.enseignant_id || null }));
    if (auteurs.length === 0) {
      setErreur('Indiquez au moins un auteur.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('enregistrer_publication', {
      p_id: existante ? existante.id : null,
      p_champs: { titre, type, revue, annee, doi, url, resume, domaine, mots_cles: motsCles },
      p_auteurs: auteurs,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messagePub(error.message));
      return;
    }
    onChange();
    if (existante) {
      onTermine?.();
      return;
    }
    const ref = (data as { reference: string } | null)?.reference ?? '';
    setMessage(`Publication enregistrée : ${ref}. Ouvrez-la dans la liste pour joindre un fichier ou suivre son statut.`);
    setTitre('');
    setRevue('');
    setAnnee('');
    setDoi('');
    setUrl('');
    setResume('');
    setDomaine('');
    setMotsCles('');
    setLignes([{ cle: prochaine, nom: '', enseignant_id: '' }]);
    setProchaine(prochaine + 1);
  };

  return (
    <form onSubmit={enregistrer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">{existante ? 'Modifier la publication' : 'Nouvelle publication'}</h3>
      <input aria-label="Titre" placeholder="Titre" required maxLength={300} value={titre} onChange={(ev) => setTitre(ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Type" value={type} onChange={(ev) => setType(ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_TYPE_PUB).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <input aria-label="Année" inputMode="numeric" placeholder="Année" maxLength={4} value={annee} onChange={(ev) => setAnnee(ev.target.value)} className={champ} />
      </div>
      <input aria-label="Revue ou éditeur" placeholder="Revue, éditeur ou événement" maxLength={200} value={revue} onChange={(ev) => setRevue(ev.target.value)} className={champ} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="DOI" placeholder="DOI (ex. 10.1234/abcd)" value={doi} onChange={(ev) => setDoi(ev.target.value)} className={champ} />
        <input aria-label="Adresse web" placeholder="Lien web (https://…)" value={url} onChange={(ev) => setUrl(ev.target.value)} className={champ} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Domaine" placeholder="Domaine" maxLength={120} value={domaine} onChange={(ev) => setDomaine(ev.target.value)} className={champ} />
        <input aria-label="Mots-clés" placeholder="Mots-clés, séparés par des virgules" maxLength={300} value={motsCles} onChange={(ev) => setMotsCles(ev.target.value)} className={champ} />
      </div>
      <textarea aria-label="Résumé" placeholder="Résumé (facultatif)" rows={4} maxLength={4000} value={resume} onChange={(ev) => setResume(ev.target.value)} className={champ} />

      <div className="space-y-2">
        <p className="text-xs font-semibold text-navy-800">Auteurs (dans l'ordre de la publication)</p>
        {lignes.map((l, i) => (
          <div key={l.cle} className="space-y-2 rounded-lg bg-slate-50 p-2">
            {ens.length > 0 && (
              <select aria-label={`Enseignant de l'auteur ${i + 1}`} value={l.enseignant_id} onChange={(ev) => choisirEns(l.cle, ev.target.value)} className={champ}>
                <option value="">Auteur hors Institut ou à saisir</option>
                {ens.map((x) => (
                  <option key={x.id} value={x.id}>
                    {[x.prenom, x.nom].filter(Boolean).join(' ')}
                  </option>
                ))}
              </select>
            )}
            <div className="flex gap-2">
              <input aria-label={`Nom de l'auteur ${i + 1}`} placeholder={`Auteur ${i + 1}`} maxLength={120} value={l.nom} onChange={(ev) => majLigne(l.cle, { nom: ev.target.value })} className={champ} />
              {lignes.length > 1 && (
                <button type="button" onClick={() => setLignes(lignes.filter((x) => x.cle !== l.cle))} className="shrink-0 rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
                  Retirer
                </button>
              )}
            </div>
          </div>
        ))}
        {lignes.length < 30 && (
          <button
            type="button"
            onClick={() => {
              setLignes([...lignes, { cle: prochaine, nom: '', enseignant_id: '' }]);
              setProchaine(prochaine + 1);
            }}
            className="w-full rounded-lg border border-navy-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-700"
          >
            Ajouter un auteur
          </button>
        )}
      </div>

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={envoi} className="flex-1 rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
          {envoi ? 'Enregistrement…' : existante ? 'Enregistrer les modifications' : 'Enregistrer la publication'}
        </button>
        {existante && onTermine && (
          <button type="button" onClick={onTermine} className="rounded-lg border border-slate-300 px-4 py-3 text-base text-slate-700">
            Annuler
          </button>
        )}
      </div>
    </form>
  );
          }
