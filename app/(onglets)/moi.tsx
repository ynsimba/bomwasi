import { useTranslation } from 'react-i18next';

import { Ecran } from '@/ui';

export default function OngletMoi() {
  const { t } = useTranslation();
  return <Ecran bords={['top']} titre={t('onglets.moi')} />;
}
