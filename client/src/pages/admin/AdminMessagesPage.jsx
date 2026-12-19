import EmptyState from '../../components/ui/EmptyState.jsx';
import LoadingSkeleton from '../../components/shared/LoadingSkeleton.jsx';
import StorefrontError from '../../components/shared/StorefrontError.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import Toast from '../../components/ui/Toast.jsx';
import { useAdminContactMessages, useMarkContactMessageRead } from '../../hooks/usePublicInfo.js';
import { formatFullDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

export default function AdminMessagesPage() {
  const messagesQuery = useAdminContactMessages();
  const markReadMutation = useMarkContactMessageRead();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-semibold text-ink">
          {t('adminMessages.title')}
        </h1>
        <p className="mt-2 text-ink-muted">{t('adminMessages.description')}</p>
      </header>

      {markReadMutation.isError && (
        <Toast message={t('adminMessages.updateError')} type="error" />
      )}
      {messagesQuery.isPending && <LoadingSkeleton className="min-h-56" />}
      {messagesQuery.isError && <StorefrontError onRetry={messagesQuery.refetch} />}
      {messagesQuery.isSuccess && messagesQuery.data.length === 0 && (
        <EmptyState message={t('adminMessages.empty')} />
      )}
      {messagesQuery.isSuccess && messagesQuery.data.length > 0 && (
        <ul className="space-y-4">
          {messagesQuery.data.map((message) => (
            <li key={message.id}>
              <Card className={message.isRead ? '' : 'border-primary-300 bg-primary-50/40'}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words font-display text-lg font-semibold text-ink">
                        {message.subject}
                      </h2>
                      <span className={`rounded-full px-2 py-1 text-xs font-medium ${message.isRead ? 'bg-surface-muted text-ink-muted' : 'bg-primary-100 text-primary-800'}`}>
                        {t(message.isRead ? 'adminMessages.read' : 'adminMessages.unread')}
                      </span>
                    </div>
                    <p className="text-sm text-ink-muted">
                      {t('adminMessages.sender', { name: message.name, contact: message.contact })}
                    </p>
                    <p className="text-sm text-ink-subtle">{formatFullDate(message.createdAt)}</p>
                    <p className="whitespace-pre-wrap break-words leading-6 text-ink">
                      {message.message}
                    </p>
                  </div>
                  {!message.isRead && (
                    <Button
                      className="shrink-0"
                      disabled={markReadMutation.isPending}
                      onClick={() => markReadMutation.mutate(message.id)}
                      variant="secondary"
                    >
                      {t('adminMessages.markRead')}
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
