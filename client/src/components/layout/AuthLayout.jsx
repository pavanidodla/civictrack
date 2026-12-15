import Icon from '../common/Icon.jsx';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-ink p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500"><Icon name="pin" /></span>
          <span className="text-xl font-bold">CivicTrack</span>
        </div>
        <div>
          <h2 className="max-w-md text-4xl font-bold leading-tight">The pothole you reported last week should not be a mystery.</h2>
          <p className="mt-4 max-w-md text-slate-300">Report a problem with a photo and a pin on the map, then follow it from first report to resolution.</p>
        </div>
        <p className="text-sm text-slate-400">Roads - Water - Waste - Streetlights - Drainage</p>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-slate-500">{subtitle}</p>
          {children}
          <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>
        </div>
      </div>
    </div>
  );
}
