import { useTranslation } from 'react-i18next';

import { Ecran } from '@/ui';

export default function OngletContraception() {
  const { t } = useTranslation();
  return <Ecran bords={['top']} titre={t('onglets.contraception')} />;
}
