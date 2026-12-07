import LanguageSwitcher from '../../components/ui/LanguageSwitcher';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <LanguageSwitcher className="fixed end-4 top-4" />
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="mb-4 mt-1 text-sm text-slate-500">{subtitle}</p>}
        {children}
      </div>
    </div>
  );
}
