import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { EVENEMENT_MAJ } from './types';

export default function CompteurNotifications() {
  const [n, setN] = useState(0);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.rpc('compter_non_lues');
    if (!error && typeof data === 'number') setN(data);
  }, []);

  useEffect(() => {
    void charger();
    const t = setInterval(() => void charger(), 60000);
    window.addEventListener(EVENEMENT_MAJ, charger);
    return () => {
      clearInterval(t);
      window.removeEventListener(EVENEMENT_MAJ, charger);
    };
  }, [charger]);

  if (n <= 0) return null;

  return (
    <span className="ml-2 rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">{n > 99 ? '99+' : n}</span>
  );
}
