import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { COLONNES_ARTICLE, fmt, type Article } from './types';

type Props = { onChange: () => void };

type Ligne = { cle: number; article_id: string; designation: string; quantite: string; prix: string };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const num = (s: string): number => Number(s.replace(',', '.')) || 0;

const ligneVide = (cle: number): Ligne => ({ cle, article_id: '', designation: '', quantite: '1', prix: '' });

const messageRpc = (m: string): string => {
  if (m.includes('Indiquez l')) return "Indiquez l'objet de la demande.";
  if (m.includes('au moins une ligne')) return 'Ajoutez au moins une ligne.';
  if (m.includes('Article introuvable')) return 'Un article choisi est introuvable ou retiré du stock.';
  if (m.includes('Quantité')) return 'Une quantité est invalide.';
  return 'Enregistrement refusé : réservé au secrétariat général administratif.';
};

export default function FormulaireDemande({ onChange }: Props) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [objet, setObjet] = useState('');
  const [justification, setJustification] = useState('');
  const [devise, setDevise] = useState('USD');
  const [lignes, setLignes] = useState<Ligne[]>([ligneVide(1)]);
  const [prochaineCle, setProchaineCle] = useState(2);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    supabase
      .from('articles_stock')
      .select(COLONNES_ARTICLE)
      .eq('actif', true)
      .order('designation')
      .then(({ data }) => setArticles((data ?? []) as Article[]));
  }, []);

  const majLigne = (cle: number, valeurs: Partial<Ligne>) =>
    setLignes(lignes.map((l) => (l.cle === cle ? { ...l, ...valeurs } : l)));

  const choisirArticle = (cle: number, id: string) => {
    const a = articles.find((x) => x.id === id);
    majLigne(cle, a ? { article_id: id, designation: a.designation } : { article_id: '' });
  };

  const ajouterLigne = () => {
    setLignes([...lignes, ligneVide(prochaineCle)]);
    setProchaineCle(prochaineCle + 1);
  };

  const total = lignes.reduce((s, l) => s + num(l.quantite) * num(l.prix), 0);

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    for (const l of lignes) {
      const q = Number(l.quantite);
      if (l.designation.trim() === '') {
        setErreur('Chaque ligne doit avoir une désignation.');
        return;
      }
      if (!Number.isInteger(q) || q < 1) {
        setErreur('Chaque quantité doit être un nombre entier supérieur à zéro.');
        return;
      }
      if (num(l.prix) < 0) {
        setErreur('Un prix ne peut pas être négatif.');
        return;
      }
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('creer_demande', {
      p_objet: objet,
      p_justification: justification,
      p_devise: devise,
      p_lignes: lignes.map((l) => ({
        article_id: l.article_id || null,
        designation: l.designation.trim(),
        quantite: Number(l.quantite),
        prix: num(l.prix),
      })),
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageRpc(error.message));
      return;
    }
    setMessage(`Demande créée : ${String(data)}. Elle attend la validation de l'administrateur du budget.`);
    setObjet('');
    setJustification('');
    setDevise('USD');
    setLignes([ligneVide(prochaineCle)]);
    setProchaineCle(prochaineCle + 1);
    onChange();
  };

  return (
    <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">Nouvelle demande d'achat</h3>
      <input aria-label="Objet" placeholder="Objet de la demande" required value={objet} onChange={(ev) => setObjet(ev.target.value)} className={champ} />
      <textarea aria-label="Justification" placeholder="Justification (facultatif)" rows={2} value={justification} onChange={(ev) => setJustification(ev.target.value)} className={champ} />
      <select aria-label="Devise" value={devise} onChange={(ev) => setDevise(ev.target.value)} className={champ}>
        <option value="USD">USD</option>
        <option value="CDF">CDF</option>
      </select>

      {lignes.map((l, i) => (
        <div key={l.cle} className="space-y-2 rounded-lg border border-slate-200 p-3">
          <p className="text-xs font-semibold text-navy-800">Ligne {i + 1}</p>
          <select aria-label={`Article de la ligne ${i + 1}`} value={l.article_id} onChange={(ev) => choisirArticle(l.cle, ev.target.value)} className={champ}>
            <option value="">Désignation libre (hors stock)</option>
            {articles.map((a) => (
              <option key={a.id} value={a.id}>
                {a.code} · {a.designation}
              </option>
            ))}
          </select>
          <input aria-label={`Désignation de la ligne ${i + 1}`} placeholder="Désignation" required value={l.designation} onChange={(ev) => majLigne(l.cle, { designation: ev.target.value })} className={champ} />
          <div className="grid grid-cols-2 gap-3">
            <input aria-label={`Quantité de la ligne ${i + 1}`} inputMode="numeric" placeholder="Quantité" required value={l.quantite} onChange={(ev) => majLigne(l.cle, { quantite: ev.target.value })} className={champ} />
            <input aria-label={`Prix unitaire estimé de la ligne ${i + 1}`} inputMode="decimal" placeholder="Prix unitaire estimé" value={l.prix} onChange={(ev) => majLigne(l.cle, { prix: ev.target.value })} className={champ} />
          </div>
          {lignes.length > 1 && (
            <button type="button" onClick={() => setLignes(lignes.filter((x) => x.cle !== l.cle))} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
              Retirer cette ligne
            </button>
          )}
        </div>
      ))}

      <button type="button" onClick={ajouterLigne} disabled={lignes.length >= 50} className="w-full rounded-lg border border-navy-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-700 disabled:opacity-50">
        Ajouter une ligne
      </button>

      <p className="text-sm font-semibold text-navy-800">Total estimé : {fmt(total, devise)}</p>

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Soumettre la demande'}
      </button>
    </form>
  );
            }
