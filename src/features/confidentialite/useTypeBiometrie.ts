import { useEffect, useState } from 'react';

import { typeBiometrie, type TypeBiometrie } from './biometrie';

/** Type de biométrie de l'appareil (null tant qu'inconnu, absent ou si `actif` est faux). */
export function useTypeBiometrie(actif = true): TypeBiometrie | null {
  const [type, setType] = useState<TypeBiometrie | null>(null);
  useEffect(() => {
    if (!actif) return;
    let vivant = true;
    void typeBiometrie().then((t) => {
      if (vivant) setType(t);
    });
    return () => {
      vivant = false;
    };
  }, [actif]);
  return actif ? type : null;
}
