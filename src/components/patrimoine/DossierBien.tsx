import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import {
  LIBELLE_CATEGORIE,
  LIBELLE_ENTRETIEN,
  LIBELLE_ETAT,
  LIBELLE_STATUT_BIEN,
  TAILLE_MAX,
  aujourdhui,
  dateFr,
  fmt,
  mimeDe,
  tailleLisible,
  type Bien,
  type Entretien,
  type MouvementBien,
  type PieceBien,
} from './types';

type Props = {
  b: Bien;
  peutGerer: boolean;
  onChange: () => void;
  onFermer: () => void;
};

type Section = 'etat' | 'affectations' | 'entretiens' | 'pieces';

const BUCKET = 'pieces-patrimoine';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const SECTIONS: { id: Section; libelle: string }[] = [
  { id: 'etat', libelle: 'État' },
  { id: 'affectations', libelle: 'Affectations' },
  { id: 'entretiens', libelle: 'Entretiens' },
  { id: 'pieces', libelle: 'Pièces' },
];

const fleche = (ancien: string | null, nouveau: string | null): string => `${ancien ?? '—'} → ${nouveau ?? ''}`;

export default function DossierBien({ b, peutGerer, onChange, onFermer }: Props) {
  const { session } = useAuth();
  const [section, setSection] = useState<Section>('affectations');
  const [mouvements, setMouvements] = useState<MouvementBien[]>([]);
  const [entretiens, setEntretiens] = useState<Entretien[]>([]);
  const [pieces, setPieces] = useState<PieceBien[]>([]);
  const [apercus, setApercus] = useState<Record<string, string>>({});
  const [etat, setEtat] = useState(b.etat);
  const [statut, setStatut] = useState(b.statut);
  const [aff, setAff] = useState({ lieu: '', affecte: '', motif: '', date: aujourdhui() });
  const [ent, setEnt] = useState({
    date: aujourdhui(),
    type: 'preventif',
    description: '',
    cout: '',
    devise: 'USD',
    prestataire: '',
    echeance: '',
  });
  const [descPiece, setDescPiece] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const [m, e, p] = await Promise.all([
      supabase
        .from('mouvements_biens')
        .select('id, date_effet, ancien_lieu, nouveau_lieu, ancien_affecte_a, nouvel_affecte_a, motif')
        .eq('bien_id', b.id)
        .order('date_effet', { ascending: false })
        .order('cree_le', { ascending: false }),
      supabase
        .from('entretiens_biens')
        .select('id, date_intervention, type_entretien, description, cout, devise, prestataire, prochaine_echeance')
        .eq('bien_id', b.id)
        .order('date_intervention', { ascending: false }),
      supabase
        .from('bien_pieces')
        .select('id, chemin, nom_fichier, type_mime, taille, description')
        .eq('bien_id', b.id)
        .order('ajoute_le', { ascending: false }),
    ]);
    setMouvements((m.data ?? []) as MouvementBien[]);
    setEntretiens((e.data ?? []) as Entretien[]);
    setPieces((p.data ?? []) as PieceBien[]);
  }, [b.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  useEffect(() => {
    const images = pieces.filter((p) => (p.type_mime ?? '').startsWith('image/')).map((p) => p.chemin);
    if (images.length === 0) {
      setApercus({});
      return;
    }
    let actif = true;
    supabase.storage
      .from(BUCKET)
      .createSignedUrls(images, 300)
      .then(({ data }) => {
        if (!actif || !data) return;
        const m: Record<string, string> = {};
        for (const d of data) {
          if (d.path && d.signedUrl) m[d.path] = d.signedUrl;
        }
        setApercus(m);
      });
    return () => {
      actif = false;
    };
  }, [pieces]);

  const dernier = entretiens[0];
  const enRetard = Boolean(dernier?.prochaine_echeance && dernier.prochaine_echeance < aujourdhui());

  const sauverEtat = async () => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('biens').update({ etat, statut }).eq('id', b.id);
    if (error) {
      setErreur('Modification refusée : réservée au secrétariat général administratif.');
      return;
    }
    setMessage('État et statut mis à jour.');
    onChange();
  };

  const affecter = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (aff.lieu.trim() === '' && aff.affecte.trim() === '') {
      setErreur('Indiquez un nouveau lieu ou une nouvelle affectation.');
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.rpc('affecter_bien', {
      p_bien: b.id,
      p_lieu: aff.lieu,
      p_affecte: aff.affecte,
      p_motif: aff.motif,
      p_date: aff.date,
    });
    setEnvoi(false);
    if (error) {
      setErreur(
        error.message.includes('futur')
          ? 'La date ne peut pas être dans le futur.'
          : 'Enregistrement refusé : réservé au secrétariat général administratif.',
      );
      return;
    }
    setMessage('Affectation enregistrée.');
    setAff({ lieu: '', affecte: '', motif: '', date: aujourdhui() });
    void charger();
    onChange();
  };

  const ajouterEntretien = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const cout = ent.cout.trim() === '' ? null : Number(ent.cout.replace(',', '.'));
    if (cout !== null && (!Number.isFinite(cout) || cout < 0)) {
      setErreur('Le coût doit être un nombre positif.');
      return;
    }
    if (ent.echeance && ent.echeance < ent.date) {
      setErreur("La prochaine échéance ne peut pas précéder la date de l'intervention.");
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.from('entretiens_biens').insert({
      bien_id: b.id,
      date_intervention: ent.date,
      type_entretien: ent.type,
      description: ent.description.trim(),
      cout,
      devise: cout !== null ? ent.devise : null,
      prestataire: ent.prestataire.trim() || null,
      prochaine_echeance: ent.echeance || null,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur('Enregistrement refusé : réservé au secrétariat général administratif.');
      return;
    }
    setMessage('Entretien enregistré.');
    setEnt({ date: aujourdhui(), type: 'preventif', description: '', cout: '', devise: 'USD', prestataire: '', echeance: '' });
    void charger();
    onChange();
  };

  const envoyerPieces = async (ev: ChangeEvent<HTMLInputElement>) => {
    const fichiers = Array.from(ev.target.files ?? []);
    ev.target.value = '';
    if (fichiers.length === 0) return;
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    let ok = 0;
    let ko = 0;
    for (let i = 0; i < fichiers.length; i += 1) {
      const f = fichiers[i];
      if (f.size > TAILLE_MAX) {
        ko += 1;
        continue;
      }
      const sur = f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const chemin = `${b.id}/${Date.now()}-${i}-${sur}`;
      const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, f, { contentType: mimeDe(f) });
      if (errUp) {
        ko += 1;
        continue;
      }
      const { error: errIns } = await supabase.from('bien_pieces').insert({
        bien_id: b.id,
        chemin,
        nom_fichier: f.name,
        type_mime: mimeDe(f),
        taille: f.size,
        description: descPiece.trim() || null,
        ajoute_par: session?.user.id,
      });
      if (errIns) ko += 1;
      else ok += 1;
    }
    setEnvoi(false);
    if (ok > 0) {
      setMessage(`${ok} fichier(s) ajouté(s).`);
      setDescPiece('');
      void charger();
    }
    if (ko > 0) setErreur(`${ko} fichier(s) refusé(s) : 10 Mo maximum, formats image, PDF, Word ou Excel.`);
  };

  const ouvrirPiece = async (p: PieceBien, telecharger: boolean) => {
    setErreur(null);
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(p.chemin, 60, telecharger ? { download: p.nom_fichier } : undefined);
    if (error || !data) {
      setErreur('Ouverture impossible : vérifiez vos droits.');
      return;
    }
    const a = document.createElement('a');
    a.href = data.signedUrl;
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{b.designation}</p>
          <p className="text-xs text-slate-500">
            {b.numero_inventaire} · {LIBELLE_CATEGORIE[b.categorie] ?? b.categorie}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p>
          {LIBELLE_STATUT_BIEN[b.statut] ?? b.statut} · {LIBELLE_ETAT[b.etat] ?? b.etat}
        </p>
        {b.lieu && <p>Lieu : {b.lieu}</p>}
        {b.affecte_a && <p>Affecté à : {b.affecte_a}</p>}
        {b.marque_modele && <p>Marque et modèle : {b.marque_modele}</p>}
        {b.numero_serie && <p>Numéro de série : {b.numero_serie}</p>}
        {b.date_acquisition && <p>Acquis le {dateFr(b.date_acquisition)}</p>}
        {b.valeur_acquisition !== null && b.devise && <p>Valeur : {fmt(b.valeur_acquisition, b.devise)}</p>}
        {b.observations && <p className="text-xs text-slate-600">{b.observations}</p>}
        {enRetard && dernier?.prochaine_echeance && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            Entretien en retard : échéance du {dateFr(dernier.prochaine_echeance)}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SECTIONS.map((s) => (
          <button key={s.id} type="button" onClick={() => setSection(s.id)} className={styleOnglet(section === s.id)}>
            {s.libelle}
          </button>
        ))}
      </div>

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {section === 'etat' &&
        (peutGerer ? (
          <div className="space-y-3">
            <select aria-label="État du bien" value={etat} onChange={(ev) => setEtat(ev.target.value)} className={champ}>
              {Object.entries(LIBELLE_ETAT).map(([cle, texte]) => (
                <option key={cle} value={cle}>
                  {texte}
                </option>
              ))}
            </select>
            <select aria-label="Statut du bien" value={statut} onChange={(ev) => setStatut(ev.target.value)} className={champ}>
              {Object.entries(LIBELLE_STATUT_BIEN).map(([cle, texte]) => (
                <option key={cle} value={cle}>
                  {texte}
                </option>
              ))}
            </select>
            <button type="button" onClick={() => void sauverEtat()} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white">
              Enregistrer l'état et le statut
            </button>
          </div>
        ) : (
          <p className="text-sm text-slate-600">Seul le secrétariat général administratif peut modifier l'état et le statut.</p>
        ))}

      {section === 'affectations' && (
        <div className="space-y-3">
          {peutGerer && (
            <form onSubmit={affecter} className="space-y-3 rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-navy-800">Changer le lieu ou l'affectation</p>
              <input aria-label="Nouveau lieu" placeholder="Nouveau lieu" value={aff.lieu} onChange={(ev) => setAff({ ...aff, lieu: ev.target.value })} className={champ} />
              <input aria-label="Nouvelle affectation" placeholder="Nouvelle affectation (personne ou service)" value={aff.affecte} onChange={(ev) => setAff({ ...aff, affecte: ev.target.value })} className={champ} />
              <input aria-label="Motif" placeholder="Motif (facultatif)" value={aff.motif} onChange={(ev) => setAff({ ...aff, motif: ev.target.value })} className={champ} />
              <label className="block text-xs text-slate-600">
                Date d'effet
                <input type="date" max={aujourdhui()} required value={aff.date} onChange={(ev) => setAff({ ...aff, date: ev.target.value })} className={`${champ} mt-1`} />
              </label>
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : "Enregistrer l'affectation"}
              </button>
            </form>
          )}
          {mouvements.length === 0 ? (
            <p className="text-sm text-slate-500">Aucun changement enregistré.</p>
          ) : (
            mouvements.map((m) => (
              <div key={m.id} className="rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-semibold text-navy-800">{dateFr(m.date_effet)}</p>
                {m.nouveau_lieu && <p className="text-xs text-slate-700">Lieu : {fleche(m.ancien_lieu, m.nouveau_lieu)}</p>}
                {m.nouvel_affecte_a && (
                  <p className="text-xs text-slate-700">Affecté à : {fleche(m.ancien_affecte_a, m.nouvel_affecte_a)}</p>
                )}
                {m.motif && <p className="text-xs text-slate-500">{m.motif}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {section === 'entretiens' && (
        <div className="space-y-3">
          {peutGerer && (
            <form onSubmit={ajouterEntretien} className="space-y-3 rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-navy-800">Enregistrer un entretien</p>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-slate-600">
                  Date
                  <input type="date" max={aujourdhui()} required value={ent.date} onChange={(ev) => setEnt({ ...ent, date: ev.target.value })} className={`${champ} mt-1`} />
                </label>
                <label className="text-xs text-slate-600">
                  Type
                  <select value={ent.type} onChange={(ev) => setEnt({ ...ent, type: ev.target.value })} className={`${champ} mt-1`}>
                    {Object.entries(LIBELLE_ENTRETIEN).map(([cle, texte]) => (
                      <option key={cle} value={cle}>
                        {texte}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <textarea aria-label="Description" placeholder="Description de l'intervention" required rows={2} value={ent.description} onChange={(ev) => setEnt({ ...ent, description: ev.target.value })} className={champ} />
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Coût" inputMode="decimal" placeholder="Coût (facultatif)" value={ent.cout} onChange={(ev) => setEnt({ ...ent, cout: ev.target.value })} className={champ} />
                <select aria-label="Devise" value={ent.devise} onChange={(ev) => setEnt({ ...ent, devise: ev.target.value })} className={champ}>
                  <option value="USD">USD</option>
                  <option value="CDF">CDF</option>
                </select>
              </div>
              <input aria-label="Prestataire" placeholder="Prestataire (facultatif)" value={ent.prestataire} onChange={(ev) => setEnt({ ...ent, prestataire: ev.target.value })} className={champ} />
              <label className="block text-xs text-slate-600">
                Prochaine échéance (facultatif)
                <input type="date" value={ent.echeance} onChange={(ev) => setEnt({ ...ent, echeance: ev.target.value })} className={`${champ} mt-1`} />
              </label>
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : "Enregistrer l'entretien"}
              </button>
            </form>
          )}
          {entretiens.length === 0 ? (
            <p className="text-sm text-slate-500">Aucun entretien enregistré.</p>
          ) : (
            entretiens.map((x) => (
              <div key={x.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-navy-800">{dateFr(x.date_intervention)}</p>
                  <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-700">
                    {LIBELLE_ENTRETIEN[x.type_entretien] ?? x.type_entretien}
                  </span>
                </div>
                <p className="text-sm text-slate-700">{x.description}</p>
                <p className="text-xs text-slate-500">
                  {[
                    x.cout !== null && x.devise ? fmt(x.cout, x.devise) : null,
                    x.prestataire,
                    x.prochaine_echeance ? `Prochaine échéance : ${dateFr(x.prochaine_echeance)}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {section === 'pieces' && (
        <div className="space-y-3">
          {peutGerer && (
            <div className="space-y-2 rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-navy-800">Ajouter des photos ou des factures</p>
              <input aria-label="Description des pièces" placeholder="Description (facultatif)" value={descPiece} onChange={(ev) => setDescPiece(ev.target.value)} className={champ} />
              <input
                type="file"
                multiple
                disabled={envoi}
                accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.doc,.docx,.xlsx"
                onChange={(ev) => void envoyerPieces(ev)}
                className="block w-full text-sm text-slate-700"
              />
              {envoi && <p className="text-xs text-slate-500">Envoi en cours…</p>}
            </div>
          )}
          {pieces.length === 0 ? (
            <p className="text-sm text-slate-500">Aucune pièce.</p>
          ) : (
            pieces.map((p) => (
              <div key={p.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
                {apercus[p.chemin] && (
                  <img src={apercus[p.chemin]} alt={p.nom_fichier} className="max-h-48 w-full rounded-lg object-contain" />
                )}
                <p className="truncate text-sm text-slate-800">{p.nom_fichier}</p>
                <p className="text-xs text-slate-500">{[p.description, tailleLisible(p.taille)].filter(Boolean).join(' · ')}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void ouvrirPiece(p, false)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                    Ouvrir
                  </button>
                  <button type="button" onClick={() => void ouvrirPiece(p, true)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                    Télécharger
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
