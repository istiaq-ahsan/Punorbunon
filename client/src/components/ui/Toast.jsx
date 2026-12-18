export default function Toast({ message, type = 'success' }) {
  const tone = type === 'error'
    ? 'border-danger bg-danger-bg text-danger'
    : 'border-success bg-success-bg text-success';

  return (
    <div
      className={`rounded-md border px-4 py-3 text-sm font-medium ${tone}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      {message}
    </div>
  );
}
