import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DetailCommunication from '../components/communication/DetailCommunication';
import FormulaireCommunication from '../components/communication/FormulaireCommunication';
import ListeCommunications from '../components/communication/ListeCommunications';
import StatsCommunication from '../components/communication/StatsCommunication';
import { COLONNES_COMMUNICATION, type Communication as Com } from '../components/communication/types';

export default function Communication() {
  const { aRole, roles } = useAuth();
  const [liste, setListe] = useState<Com[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  // Tout compte du personnel peut lire. Un compte « lecteur » de la bibliothèque n'y a pas accès.
  const autorise = roles.some((r) => r !== 'lecteur');
  const peutGerer = aRole('cellule_comm');
  const estDG = aRole('dg');
  const detail = peutGerer || estDG;

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('communications')
      .select(COLONNES_COMMUNICATION)
      .order('cree_le', { ascending: false });
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setListe((data as Com[] | null) ?? []);
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    if (autorise) void charger();
  }, [autorise, charger]);

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">Cette page est réservée au personnel de l'Institut.</p>
      </div>
    );
  }

  const choisi = liste.find((c) => c.id === choisiId) ?? null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Cellule communication</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Communication</h1>
        <p className="mt-1 text-sm text-navy-100">Annonces, communiqués, notes de service et événements de l'Institut.</p>
      </section>

      {erreur && <p className="text-sm text-red-700">Communications indisponibles : vérifiez vos droits.</p>}

      <StatsCommunication version={version} detail={detail} />

      {choisi && (
        <DetailCommunication
          key={choisi.id}
          c={choisi}
          peutGerer={peutGerer}
          estDG={estDG}
          onChange={charger}
          onFermer={() => setChoisiId(null)}
        />
      )}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Rédiger une communication'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireCommunication onChange={charger} />
            </div>
          )}
        </div>
      )}

      <ListeCommunications
        liste={liste}
        detail={detail}
        onChoisir={(c) => {
          setChoisiId(c.id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
         }
