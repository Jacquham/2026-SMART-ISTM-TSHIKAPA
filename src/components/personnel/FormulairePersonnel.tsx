import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';

type Props = { onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';
const VIDE = {
  nom: '',
  prenom: '',
  sexe: '',
  date_naissance: '',
  lieu_naissance: '',
  telephone: '',
  email: '',
  adresse: '',
  poste: '',
  service: '',
  date_engagement: '',
};

export default function FormulairePersonnel({ onChange }: Props) {
  const { session } = useAuth();
  const [v, setV] = useState(VIDE);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { data, error } = await supabase
      .from('personnel_admin')
      .insert({
        nom: v.nom.trim(),
        prenom: v.prenom.trim(),
        sexe: v.sexe || null,
        date_naissance: v.date_naissance || null,
        lieu_naissance: v.lieu_naissance.trim() || null,
        telephone: v.telephone.trim() || null,
        email: v.email.trim() || null,
        adresse: v.adresse.trim() || null,
        poste: v.poste.trim(),
        service: v.service.trim() || null,
        date_engagement: v.date_engagement || null,
        cree_par: session?.user.id,
      })
      .select('id, matricule')
      .single();
    if (error || !data) {
      setEnvoi(false);
      setErreur('Enregistrement refusé : vérifiez vos droits et les champs.');
      return;
    }
    if (v.date_engagement) {
      await supabase.rpc('enregistrer_mouvement', {
        p_personnel: data.id,
        p_type: 'engagement',
        p_date: v.date_engagement,
        p_details: 'Engagement',
        p_ref: '',
      });
    }
    setEnvoi(false);
    setMessage(`Dossier créé : ${String(data.matricule)}`);
    setV(VIDE);
    onChange();
  };

  return (
    <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-navy-800">Nouveau dossier du personnel</h2>
      <p className="text-xs text-slate-500">Données fictives uniquement pendant la phase de test.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Nom" placeholder="Nom" required value={v.nom} onChange={(ev) => maj('nom', ev.target.value)} className={champ} />
        <input aria-label="Prénom" placeholder="Prénom" required value={v.prenom} onChange={(ev) => maj('prenom', ev.target.value)} className={champ} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Sexe" value={v.sexe} onChange={(ev) => maj('sexe', ev.target.value)} className={champ}>
          <option value="">Sexe…</option>
          <option value="M">Masculin</option>
          <option value="F">Féminin</option>
        </select>
        <input aria-label="Date de naissance" type="date" value={v.date_naissance} onChange={(ev) => maj('date_naissance', ev.target.value)} className={champ} />
      </div>
      <input aria-label="Lieu de naissance" placeholder="Lieu de naissance" value={v.lieu_naissance} onChange={(ev) => maj('lieu_naissance', ev.target.value)} className={champ} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Téléphone" type="tel" placeholder="Téléphone" value={v.telephone} onChange={(ev) => maj('telephone', ev.target.value)} className={champ} />
        <input aria-label="Adresse e-mail" type="email" placeholder="Adresse e-mail" value={v.email} onChange={(ev) => maj('email', ev.target.value)} className={champ} />
      </div>
      <input aria-label="Adresse" placeholder="Adresse" value={v.adresse} onChange={(ev) => maj('adresse', ev.target.value)} className={champ} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Poste" placeholder="Poste ou fonction" required value={v.poste} onChange={(ev) => maj('poste', ev.target.value)} className={champ} />
        <input aria-label="Service" placeholder="Service" value={v.service} onChange={(ev) => maj('service', ev.target.value)} className={champ} />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-navy-800">Date d'engagement</label>
        <input type="date" value={v.date_engagement} onChange={(ev) => maj('date_engagement', ev.target.value)} className={champ} />
      </div>
      {erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}
      {message && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="btn-primary w-full py-3">
        {envoi ? 'Enregistrement…' : 'Créer le dossier'}
      </button>
    </form>
  );
    }
