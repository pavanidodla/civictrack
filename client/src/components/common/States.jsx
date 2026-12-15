import Icon from './Icon.jsx';

export function Loader({ label = 'Loading...', fullscreen = false }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-sm text-slate-500 ${fullscreen ? 'min-h-screen' : 'py-16'}`} role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="rounded-full bg-red-50 p-3 text-red-600"><Icon name="alert" /></span>
      <p className="font-semibold text-slate-800">We couldn't load this</p>
      <p className="max-w-md text-sm text-slate-500">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn-secondary">Try again</button>}
    </div>
  );
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span className="rounded-full bg-slate-100 p-3 text-slate-500"><Icon name="inbox" /></span>
      <p className="font-semibold text-slate-800">{title}</p>
      {message && <p className="max-w-md text-sm text-slate-500">{message}</p>}
      {action}
    </div>
  );
}
