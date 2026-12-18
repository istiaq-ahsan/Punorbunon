import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FormField from '../../components/ui/FormField.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import { MIN_DONATION_BAGS } from '../../lib/constants.js';
import { t } from '../../lib/i18n.js';
import { useDonationFormOptions, useSubmitDonation } from '../../hooks/useDonations.js';

export default function DonatePage() {
  const optionsQuery = useDonationFormOptions();
  const submitDonation = useSubmitDonation();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    area: '',
    pickupDay: '',
    itemTypes: [],
    estBags: '',
  });
  const [createdDonation, setCreatedDonation] = useState(null);
  const [submitError, setSubmitError] = useState(false);

  useEffect(() => {
    if (!optionsQuery.data) return;
    const { defaultDonor, defaultAddress, areas, pickupDays } = optionsQuery.data;
    setForm((current) => ({
      ...current,
      name: current.name || defaultDonor?.name || '',
      phone: current.phone || defaultDonor?.phone || '',
      address: current.address || defaultAddress?.line || '',
      area: current.area || (
        areas.includes(defaultAddress?.area) ? defaultAddress.area : areas[0]
      ),
      pickupDay: current.pickupDay || pickupDays[0],
    }));
  }, [optionsQuery.data]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function toggleItemType(itemType) {
    setForm((current) => ({
      ...current,
      itemTypes: current.itemTypes.includes(itemType)
        ? current.itemTypes.filter((value) => value !== itemType)
        : [...current.itemTypes, itemType],
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError(false);
    try {
      setCreatedDonation(await submitDonation.mutateAsync(form));
    } catch {
      setSubmitError(true);
    }
  }

  if (optionsQuery.isPending) return <LoadingSkeleton className="min-h-96" />;
  if (optionsQuery.isError) return <StorefrontError onRetry={optionsQuery.refetch} />;

  if (createdDonation) {
    return (
      <Card
        className="mx-auto max-w-2xl space-y-4"
        title={t('donation.confirmationTitle')}
      >
        <p className="text-ink-muted">{t('donation.confirmationMessage')}</p>
        <p className="font-medium text-ink">
          {t('donation.trackingNumber', { id: createdDonation.id })}
        </p>
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
          to={`/donations/${createdDonation.id}`}
        >
          {t('donation.track')}
        </Link>
      </Card>
    );
  }

  if (!optionsQuery.data.itemTypes.length) {
    return <EmptyState message={t('donation.noItemTypes')} />;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card
        description={t('donation.description')}
        title={t('donation.title')}
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
          <FormField
            autoComplete="name"
            id="donor-name"
            label={t('donation.name')}
            onChange={(event) => updateField('name', event.target.value)}
            required
            value={form.name}
          />
          <FormField
            autoComplete="tel"
            id="donor-phone"
            label={t('donation.phone')}
            onChange={(event) => updateField('phone', event.target.value)}
            required
            type="tel"
            value={form.phone}
          />
          <label className="block space-y-1">
            <span className="text-sm font-medium text-ink">{t('donation.address')}</span>
            <textarea
              autoComplete="street-address"
              className="min-h-24 w-full rounded-md border border-line bg-surface px-3 py-2 text-ink"
              onChange={(event) => updateField('address', event.target.value)}
              required
              value={form.address}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-ink">{t('donation.area')}</span>
            <select
              className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
              onChange={(event) => updateField('area', event.target.value)}
              required
              value={form.area}
            >
              {optionsQuery.data.areas.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium text-ink">{t('donation.pickupDay')}</span>
            <select
              className="min-h-11 w-full rounded-md border border-line bg-surface px-3 text-ink"
              onChange={(event) => updateField('pickupDay', event.target.value)}
              required
              value={form.pickupDay}
            >
              {optionsQuery.data.pickupDays.map((day) => (
                <option key={day} value={day}>{t(`pickupDay.${day}`)}</option>
              ))}
            </select>
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-ink">{t('donation.itemTypes')}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {optionsQuery.data.itemTypes.map((itemType) => (
                <label className="flex min-h-11 items-center gap-3" key={itemType}>
                  <input
                    checked={form.itemTypes.includes(itemType)}
                    onChange={() => toggleItemType(itemType)}
                    type="checkbox"
                    value={itemType}
                  />
                  <span className="text-ink">{t(`donation.itemType.${itemType}`)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <FormField
            id="donation-estimated-bags"
            label={t('donation.estimatedBags')}
            min={MIN_DONATION_BAGS}
            onChange={(event) => updateField('estBags', event.target.value)}
            required
            step={MIN_DONATION_BAGS}
            type="number"
            value={form.estBags}
          />
          {submitError && (
            <p className="text-sm text-danger" role="alert">{t('donation.submitError')}</p>
          )}
          <Button className="w-full sm:w-auto" disabled={submitDonation.isPending} type="submit">
            {t(submitDonation.isPending ? 'donation.submitting' : 'donation.submit')}
          </Button>
        </form>
      </Card>
    </div>
  );
}
