import Button from '../ui/Button.jsx';
import { useLanguage } from '../../app/LanguageContext.jsx';
import { t } from '../../lib/i18n.js';

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  const nextLanguage = language === 'en' ? 'bn' : 'en';

  return (
    <Button
      aria-label={t(language === 'en' ? 'language.switchToBangla' : 'language.switchToEnglish')}
      onClick={() => setLanguage(nextLanguage)}
      size="sm"
      variant="secondary"
    >
      {t(language === 'en' ? 'language.bangla' : 'language.english')}
    </Button>
  );
}
