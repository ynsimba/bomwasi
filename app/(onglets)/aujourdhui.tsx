import { useTranslation } from 'react-i18next';

import { Ecran } from '@/ui';

export default function OngletAujourdhui() {
  const { t } = useTranslation();
  return <Ecran bords={['top']} titre={t('onglets.aujourdhui')} />;
}
