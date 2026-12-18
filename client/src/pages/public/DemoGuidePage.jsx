import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import useAuth from '../../hooks/useAuth.js';
import { t } from '../../lib/i18n.js';

const journeys = [
  {
    titleKey: 'demoGuide.journey.1.title',
    descriptionKey: 'demoGuide.journey.1.description',
    steps: [
      { role: 'guest', path: '/donate' },
      { role: 'admin', path: '/admin/donations' },
      { role: 'delivery', path: '/delivery' },
    ],
  },
  {
    titleKey: 'demoGuide.journey.2.title',
    descriptionKey: 'demoGuide.journey.2.description',
    steps: [
      { role: 'seller', path: '/seller/pieces/new' },
      { role: 'trainer', path: '/trainer/review' },
    ],
  },
  {
    titleKey: 'demoGuide.journey.3.title',
    descriptionKey: 'demoGuide.journey.3.description',
    steps: [
      { role: 'admin', path: '/admin/products' },
      { role: 'customer', path: '/shop' },
      { role: 'delivery', path: '/delivery' },
    ],
  },
  {
    titleKey: 'demoGuide.journey.4.title',
    descriptionKey: 'demoGuide.journey.4.description',
    steps: [{ role: 'delivery', path: '/delivery' }],
  },
  {
    titleKey: 'demoGuide.journey.5.title',
    descriptionKey: 'demoGuide.journey.5.description',
    steps: [
      { role: 'admin', path: '/admin/payouts' },
      { role: 'seller', path: '/seller/earnings' },
    ],
  },
];

export default function DemoGuidePage() {
  const navigate = useNavigate();
  const { signOut, switchDemoRole, user } = useAuth();
  const [openingStep, setOpeningStep] = useState(null);
  const [hasError, setHasError] = useState(false);

  async function openStep(role, path) {
    const stepKey = `${role}:${path}`;
    setOpeningStep(stepKey);
    setHasError(false);
    try {
      if (role === 'guest') {
        if (user) await signOut();
      } else if (user?.role !== role) {
        await switchDemoRole(role);
      }
      setOpeningStep(null);
      navigate(path);
    } catch {
      setOpeningStep(null);
      setHasError(true);
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-ink">
          {t('demoGuide.title')}
        </h1>
        <p className="max-w-prose text-ink-muted">{t('demoGuide.description')}</p>
      </header>
      {hasError && (
        <p className="rounded-md bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">
          {t('demoGuide.switchError')}
        </p>
      )}
      <ol className="grid gap-4 lg:grid-cols-2">
        {journeys.map((journey) => (
          <li key={journey.titleKey}>
            <Card
              className="h-full space-y-4"
              description={t(journey.descriptionKey)}
              title={t(journey.titleKey)}
            >
              <div className="flex flex-wrap gap-2">
                {journey.steps.map(({ role, path }) => {
                  const stepKey = `${role}:${path}`;
                  return (
                    <Button
                      className="w-full sm:w-auto"
                      disabled={openingStep !== null}
                      key={stepKey}
                      onClick={() => openStep(role, path)}
                      variant="secondary"
                    >
                      {t('demoGuide.openAs', {
                        role: t(role === 'guest' ? 'role.guest' : `role.${role}`),
                      })}
                    </Button>
                  );
                })}
              </div>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
