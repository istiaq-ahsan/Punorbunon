import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import FormField from '../../components/ui/FormField.jsx';
import Toast from '../../components/ui/Toast.jsx';
import { useLanguage } from '../../app/LanguageContext.jsx';
import { usePublicInfo, useSubmitContactMessage } from '../../hooks/usePublicInfo.js';
import { createContactSchema } from '../../lib/contactValidation.js';
import { t } from '../../lib/i18n.js';

function getContactFormSchema() {
  return createContactSchema({
    name: t('contact.error.name'),
    nameMax: t('contact.error.nameMax'),
    contact: t('contact.error.contact'),
    subject: t('contact.error.subject'),
    subjectMax: t('contact.error.subjectMax'),
    messageMin: t('contact.error.messageMin'),
    messageMax: t('contact.error.messageMax'),
  });
}

export default function ContactPage() {
  const { language } = useLanguage();
  const infoQuery = usePublicInfo();
  const submitMutation = useSubmitContactMessage();
  const [submitted, setSubmitted] = useState(false);
  const schema = useMemo(() => getContactFormSchema(), [language]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  async function submit(values) {
    setSubmitted(false);
    try {
      await submitMutation.mutateAsync(values);
      reset();
      setSubmitted(true);
    } catch {
      setSubmitted(false);
    }
  }

  return (
    <div className="space-y-8">
      <header className="max-w-3xl space-y-3">
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
          {t('contact.title')}
        </h1>
        <p className="text-lg text-ink-muted">{t('contact.description')}</p>
      </header>

      {submitted && (
        <div className="fixed bottom-4 right-4 z-[60] w-[calc(100%-2rem)] max-w-md">
          <Toast message={t('contact.success')} />
        </div>
      )}
      {submitMutation.isError && (
        <Toast message={t('contact.submitError')} type="error" />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.6fr)]">
        <Card title={t('contact.formTitle')} description={t('contact.localOnly')}>
          <form className="space-y-4" noValidate onSubmit={handleSubmit(submit)}>
            <FormField
              autoComplete="name"
              error={errors.name?.message}
              id="contact-name"
              label={t('contact.name')}
              {...register('name')}
            />
            <FormField
              autoComplete="email"
              error={errors.contact?.message}
              id="contact-method"
              label={t('contact.contactMethod')}
              placeholder={t('contact.contactPlaceholder')}
              {...register('contact')}
            />
            <FormField
              error={errors.subject?.message}
              id="contact-subject"
              label={t('contact.subject')}
              {...register('subject')}
            />
            <div className="space-y-1">
              <label className="block text-sm font-medium text-ink" htmlFor="contact-message">
                {t('contact.message')}
              </label>
              <textarea
                className="min-h-36 w-full rounded-md border border-line bg-surface px-3 py-2 text-base text-ink outline-none transition-shadow focus:border-primary-600 focus:ring-2 focus:ring-primary-200"
                id="contact-message"
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? 'contact-message-error' : undefined}
                {...register('message')}
              />
              {errors.message && (
                <p className="text-sm text-danger" id="contact-message-error">{errors.message.message}</p>
              )}
            </div>
            <Button disabled={submitMutation.isPending} type="submit">
              {t(submitMutation.isPending ? 'contact.sending' : 'contact.submit')}
            </Button>
          </form>
        </Card>

        <Card title={t('contact.detailsTitle')}>
          <p className="mb-4 text-sm leading-6 text-ink-muted">{t('contact.detailsPlaceholder')}</p>
          {infoQuery.isPending && <LoadingSkeleton className="min-h-24" />}
          {infoQuery.isError && <StorefrontError onRetry={infoQuery.refetch} />}
          {infoQuery.isSuccess && infoQuery.data.contactDetails.length === 0 && (
            <EmptyState message={t('contact.detailsEmpty')} />
          )}
          {infoQuery.isSuccess && infoQuery.data.contactDetails.length > 0 && (
            <dl className="space-y-3">
              {infoQuery.data.contactDetails.map((detail) => (
                <div className="rounded-md bg-surface-muted p-3" key={detail.id}>
                  <dt className="font-medium text-ink">{t(detail.labelKey)}</dt>
                  <dd className="mt-1 text-sm text-ink-muted">{t('contact.placeholderValue')}</dd>
                </div>
              ))}
            </dl>
          )}
          <Link className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-primary-700 underline" to="/about">
            {t('contact.aboutLink')}
          </Link>
        </Card>
      </div>
    </div>
  );
}
