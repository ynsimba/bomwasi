import { useTranslation } from 'react-i18next';

import { Ecran } from '@/ui';

export default function OngletCalendrier() {
  const { t } = useTranslation();
  return <Ecran bords={['top']} titre={t('onglets.calendrier')} />;
}
