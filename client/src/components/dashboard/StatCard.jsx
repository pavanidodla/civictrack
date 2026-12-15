import Icon from '../common/Icon.jsx';

const TONES = {
  brand: 'bg-brand-50 text-brand-700',
  amber: 'bg-amber-50 text-amber-700',
  indigo: 'bg-indigo-50 text-indigo-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-50 text-red-700',
  slate: 'bg-slate-100 text-slate-600',
};

export default function StatCard({ label, value, icon, tone = 'brand', hint }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <span className={`rounded-xl p-3 ${TONES[tone]}`}><Icon name={icon} className="h-6 w-6" /></span>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value ?? '-'}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}
