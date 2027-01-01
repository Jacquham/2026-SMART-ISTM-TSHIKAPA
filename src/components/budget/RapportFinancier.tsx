import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_CATEGORIE, fmt } from './types';
import { enteteInstitutionnelleHtml } from '../../lib/enteteInstitutionnelle';

type Ligne = {
  code: string;
  libelle: string;
  categorie: string;
  devise: string;
  prevu: number;
  engage: number;
  attente: number;
  depense: number;
};

type MoisDepense = { mois: string; devise: string; total: number };
type MoisPaie = { mois: string; devise: string; net: number; n: number };

type Rapport = {
  annee: number;
  lignes: Ligne[];
  depenses_mois: MoisDepense[];
  paie_visible: boolean;
  paie_mois: MoisPaie[] | null;
};

type Agg = { prevu: number; engage: number; attente: number; depense: number };

const vide = (): Agg => ({ prevu: 0, engage: 0, attente: 0, depense: 0 });

const ajouter = (a: Agg, l: Ligne): Agg => ({
  prevu: a.prevu + Number(l.prevu),
  engage: a.engage + Number(l.engage),
  attente: a.attente + Number(l.attente),
  depense: a.depense + Number(l.depense),
});

const taux = (a: number, b: number): string => `${b > 0 ? (Math.round((a / b) * 1000) / 10).toLocaleString('fr-FR') : '0'} %`;

const nomMois = (m: string): string =>
  new Date(`${m}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

const echapper = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default function RapportFinancier({ annee }: { annee: number }) {
  const [rapport, setRapport] = useState<Rapport | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let actif = true;
    supabase.rpc('rapport_financier', { p_annee: annee }).then(({ data, error }) => {
      if (!actif) return;
      if (error) {
        setErreur('Rapport indisponible : vérifiez vos droits.');
        setRapport(null);
        return;
      }
      setErreur(null);
      setRapport(data as Rapport);
    });
    return () => {
      actif = false;
    };
  }, [annee]);

  if (erreur) return <p className="text-sm text-red-700">{erreur}</p>;
  if (!rapport) return <p className="text-sm text-slate-500">Chargement…</p>;

  const parDevise: Record<string, Agg> = {};
  const parCategorie: Record<string, Agg> = {};
  for (const l of rapport.lignes) {
    parDevise[l.devise] = ajouter(parDevise[l.devise] ?? vide(), l);
    const cle = `${l.devise}|${l.categorie}`;
    parCategorie[cle] = ajouter(parCategorie[cle] ?? vide(), l);
  }
  const devises = Object.keys(parDevise).sort();
  const categories = Object.keys(parCategorie).sort();

  const imprimer = () => {
    const blocsDevise = devises
      .map((d) => {
        const t = parDevise[d];
        const lignesCat = categories
          .filter((c) => c.startsWith(`${d}|`))
          .map((c) => {
            const a = parCategorie[c];
            const nom = LIBELLE_CATEGORIE[c.split('|')[1]] ?? c.split('|')[1];
            return `<tr><td>${echapper(nom)}</td><td class="r">${fmt(a.prevu, d)}</td><td class="r">${fmt(a.engage, d)}</td><td class="r">${fmt(a.depense, d)}</td><td class="r">${fmt(a.prevu - a.engage, d)}</td></tr>`;
          })
          .join('');
        const lignesBudget = rapport.lignes
          .filter((l) => l.devise === d)
          .map(
            (l) =>
              `<tr><td>${echapper(l.code)} ${echapper(l.libelle)}</td><td class="r">${fmt(l.prevu, d)}</td><td class="r">${fmt(l.engage, d)}</td><td class="r">${fmt(l.depense, d)}</td><td class="r">${fmt(l.prevu - l.engage, d)}</td></tr>`,
          )
          .join('');
        return `<h2>Monnaie : ${d}</h2>
<p>Prévu : <b>${fmt(t.prevu, d)}</b> · Engagé : <b>${fmt(t.engage, d)}</b> (${taux(t.engage, t.prevu)}) · Payé : <b>${fmt(t.depense, d)}</b> · Disponible : <b>${fmt(t.prevu - t.engage, d)}</b></p>
<h3>Par catégorie</h3>
<table><tr><th>Catégorie</th><th>Prévu</th><th>Engagé</th><th>Payé</th><th>Disponible</th></tr>${lignesCat}</table>
<h3>Par ligne budgétaire</h3>
<table><tr><th>Ligne</th><th>Prévu</th><th>Engagé</th><th>Payé</th><th>Disponible</th></tr>${lignesBudget}</table>`;
      })
      .join('');
    const moisDep = rapport.depenses_mois
      .map((m) => `<tr><td>${echapper(nomMois(m.mois))}</td><td class="r">${fmt(m.total, m.devise)}</td></tr>`)
      .join('');
    const moisPaie = (rapport.paie_mois ?? [])
      .map(
        (m) =>
          `<tr><td>${echapper(nomMois(m.mois))}</td><td class="r">${m.n} fiche(s)</td><td class="r">${fmt(m.net, m.devise)}</td></tr>`,
      )
      .join('');
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Rapport financier ${rapport.annee}</title>
<style>
@page{size:A4;margin:14mm}
*{box-sizing:border-box}
body{font-family:Arial,sans-serif;margin:0;color:#172033}
.entete-institutionnelle{display:flex;align-items:center;gap:14px;padding-bottom:10px;border-bottom:2px solid #1f3a6e;margin-bottom:18px}
.entete-institutionnelle img{width:82px;height:82px;object-fit:contain;flex:0 0 82px}
.entete-texte{flex:1;text-align:center;line-height:1.25}
.entete-texte p{margin:2px 0}
.entete-texte .pays{font-size:11px;font-weight:700}
.entete-texte .ministere{font-size:10px}
.entete-texte .institut{font-size:14px;font-weight:700;color:#1f3a6e}
.entete-texte .sigle,.entete-texte .service{font-size:10px;font-weight:600}
.entete-texte h1{font-size:18px;margin:10px 0 0;color:#1f3a6e}
h2{font-size:16px;margin:24px 0 6px}
h3{font-size:13px;margin:14px 0 6px;color:#444}
table{width:100%;border-collapse:collapse;margin-bottom:8px}
th,td{border:1px solid #bbb;padding:6px;font-size:12px;text-align:left}
th{background:#eee}.r{text-align:right}p{font-size:13px}
@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
</style></head><body>
${enteteInstitutionnelleHtml(`RAPPORT FINANCIER — ${rapport.annee}`, 'ADMINISTRATION FINANCIÈRE')}
<p>Édité le ${new Date().toLocaleDateString('fr-FR')}</p>
${blocsDevise || '<p>Aucune ligne budgétaire pour cette année.</p>'}
<h2>Dépenses payées par mois</h2>
<table><tr><th>Mois</th><th>Total</th></tr>${moisDep || '<tr><td colspan="2">Aucune dépense.</td></tr>'}</table>
${
  rapport.paie_visible
    ? `<h2>Paie validée par mois (net)</h2><table><tr><th>Mois</th><th>Fiches</th><th>Net</th></tr>${moisPaie || '<tr><td colspan="3">Aucune fiche validée.</td></tr>'}</table>`
    : ''
}
</body></html>`;
    const w = window.open('', '_blank');
    if (!w) {
      setErreur("Le navigateur a bloqué l'ouverture du rapport. Autorisez les fenêtres pour ce site.");
      return;
    }
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  };

  return (
    <section className="space-y-4">
      <button
        type="button"
        onClick={imprimer}
        className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700"
      >
        Imprimer le rapport {rapport.annee}
      </button>

      {devises.length === 0 && <p className="text-sm text-slate-500">Aucune ligne budgétaire pour {rapport.annee}.</p>}

      {devises.map((d) => {
        const t = parDevise[d];
        return (
          <div key={d} className="card space-y-2 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Synthèse {rapport.annee} en {d}
            </p>
            <p className="text-sm text-slate-700">Prévu : {fmt(t.prevu, d)}</p>
            <p className="text-sm text-slate-700">
              Engagé : {fmt(t.engage, d)} ({taux(t.engage, t.prevu)})
            </p>
            <p className="text-sm text-slate-700">
              Payé : {fmt(t.depense, d)} · Reste à payer sur engagements : {fmt(t.engage - t.depense, d)}
            </p>
            {t.attente > 0 && (
              <p className="text-xs text-gold-600">Engagements en attente d'approbation : {fmt(t.attente, d)}</p>
            )}
            <p className="text-base font-bold text-navy-800">Disponible : {fmt(t.prevu - t.engage, d)}</p>
          </div>
        );
      })}

      {categories.length > 0 && (
        <div className="card space-y-2 p-4">
          <h3 className="text-sm font-semibold text-navy-800">Par catégorie</h3>
          {categories.map((c) => {
            const [d, cat] = c.split('|');
            const a = parCategorie[c];
            return (
              <div key={c} className="rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-semibold text-navy-800">
                  {LIBELLE_CATEGORIE[cat] ?? cat} ({d})
                </p>
                <p className="text-xs text-slate-700">
                  Prévu : {fmt(a.prevu, d)} · Engagé : {fmt(a.engage, d)} ({taux(a.engage, a.prevu)}) · Payé :{' '}
                  {fmt(a.depense, d)}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {rapport.lignes.length > 0 && (
        <div className="card space-y-2 p-4">
          <h3 className="text-sm font-semibold text-navy-800">Par ligne budgétaire</h3>
          {rapport.lignes.map((l) => {
            const pct = Number(l.prevu) > 0 ? Math.min(100, (Number(l.engage) / Number(l.prevu)) * 100) : 0;
            return (
              <div key={`${l.code}-${l.devise}`} className="space-y-1 rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-semibold text-navy-800">
                  {l.code} · {l.libelle}
                </p>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full bg-green-600" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-xs text-slate-700">
                  Prévu : {fmt(l.prevu, l.devise)} · Engagé : {fmt(l.engage, l.devise)} · Payé : {fmt(l.depense, l.devise)}
                </p>
                <p className="text-xs font-semibold text-navy-800">
                  Disponible : {fmt(Number(l.prevu) - Number(l.engage), l.devise)}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <div className="card space-y-2 p-4">
        <h3 className="text-sm font-semibold text-navy-800">Dépenses payées par mois</h3>
        {rapport.depenses_mois.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune dépense pour {rapport.annee}.</p>
        ) : (
          rapport.depenses_mois.map((m) => (
            <p key={`${m.mois}-${m.devise}`} className="text-sm text-slate-700">
              {nomMois(m.mois)} : <b>{fmt(m.total, m.devise)}</b>
            </p>
          ))
        )}
      </div>

      {rapport.paie_visible && (
        <div className="card space-y-2 p-4">
          <h3 className="text-sm font-semibold text-navy-800">Paie validée par mois (net)</h3>
          {(rapport.paie_mois ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">Aucune fiche de paie validée pour {rapport.annee}.</p>
          ) : (
            (rapport.paie_mois ?? []).map((m) => (
              <p key={`${m.mois}-${m.devise}`} className="text-sm text-slate-700">
                {nomMois(m.mois)} : <b>{fmt(m.net, m.devise)}</b> ({m.n} fiche(s))
              </p>
            ))
          )}
        </div>
      )}
    </section>
  );
  }
