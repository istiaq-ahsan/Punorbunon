import { useState } from 'react';
import Button from '../components/ui/Button.jsx';
import Card from '../components/ui/Card.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import FormField from '../components/ui/FormField.jsx';
import Modal from '../components/ui/Modal.jsx';
import StatCard from '../components/ui/StatCard.jsx';
import StatusChip from '../components/ui/StatusChip.jsx';
import Toast from '../components/ui/Toast.jsx';
import { t } from '../lib/i18n.js';
import { previewColumns } from '../lib/uiPreviewData.js';

export default function UIShowcasePage() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-sm font-medium text-primary-700">{t('app.name')}</p>
        <h1 className="font-display text-3xl font-semibold text-ink">{t('preview.title')}</h1>
        <p className="max-w-prose text-ink-muted">{t('preview.description')}</p>
      </header>

      <section aria-labelledby="preview-buttons">
        <h2 className="mb-3 font-display text-xl font-semibold text-ink" id="preview-buttons">
          {t('preview.buttons')}
        </h2>
        <div className="flex flex-wrap gap-3">
          <Button>{t('preview.primary')}</Button>
          <Button variant="secondary">{t('preview.secondary')}</Button>
          <Button variant="accent">{t('preview.accent')}</Button>
          <Button variant="danger">{t('preview.danger')}</Button>
          <Button variant="ghost">{t('preview.ghost')}</Button>
          <Button disabled>{t('preview.disabled')}</Button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2" aria-label={t('preview.cards')}>
        <Card
          description={t('preview.cardDescription')}
          title={t('preview.cardTitle')}
          footer={<span className="text-sm text-ink-muted">{t('preview.cardFooter')}</span>}
        >
          <p className="text-ink-muted">{t('preview.cardBody')}</p>
        </Card>
        <StatCard
          label={t('preview.statLabel')}
          note={t('preview.statNote')}
          value={t('preview.noMetric')}
        />
      </section>

      <section className="space-y-3" aria-labelledby="preview-status">
        <h2 className="font-display text-xl font-semibold text-ink" id="preview-status">
          {t('preview.statusChips')}
        </h2>
        <StatusChip label={t('status.submitted')} status="submitted" />
        <StatusChip label={t('status.inProgress')} status="in_progress" />
        <StatusChip label={t('status.approved')} status="approved" />
        <StatusChip label={t('status.rejected')} status="rejected" />
      </section>

      <section className="space-y-3" aria-labelledby="preview-table">
        <h2 className="font-display text-xl font-semibold text-ink" id="preview-table">
          {t('preview.dataTable')}
        </h2>
        <DataTable columns={previewColumns} emptyMessage={t('preview.tableEmpty')} rows={[]} />
      </section>

      <section className="max-w-lg space-y-4" aria-labelledby="preview-form">
        <h2 className="font-display text-xl font-semibold text-ink" id="preview-form">
          {t('preview.formField')}
        </h2>
        <FormField
          hint={t('preview.fieldHint')}
          id="preview-email"
          label={t('preview.fieldLabel')}
          placeholder={t('preview.fieldPlaceholder')}
        />
        <FormField
          error={t('preview.fieldError')}
          id="preview-invalid"
          label={t('preview.invalidFieldLabel')}
        />
      </section>

      <section className="space-y-3" aria-labelledby="preview-notifications">
        <h2 className="font-display text-xl font-semibold text-ink" id="preview-notifications">
          {t('preview.feedback')}
        </h2>
        <Toast message={t('preview.successToast')} />
        <Toast message={t('preview.errorToast')} type="error" />
      </section>

      <section className="space-y-3" aria-labelledby="preview-empty">
        <h2 className="font-display text-xl font-semibold text-ink" id="preview-empty">
          {t('preview.emptyState')}
        </h2>
        <EmptyState
          actionLabel={t('preview.emptyAction')}
          message={t('preview.emptyMessage')}
          onAction={() => {}}
        />
      </section>

      <section className="space-y-3" aria-labelledby="preview-modal">
        <h2 className="font-display text-xl font-semibold text-ink" id="preview-modal">
          {t('preview.modal')}
        </h2>
        <Button onClick={() => setModalOpen(true)} variant="secondary">
          {t('preview.openModal')}
        </Button>
        <Modal
          footer={<Button onClick={() => setModalOpen(false)}>{t('ui.confirm')}</Button>}
          onClose={() => setModalOpen(false)}
          open={modalOpen}
          title={t('preview.modalTitle')}
        >
          <p className="text-ink-muted">{t('preview.modalBody')}</p>
        </Modal>
      </section>
    </div>
  );
}
