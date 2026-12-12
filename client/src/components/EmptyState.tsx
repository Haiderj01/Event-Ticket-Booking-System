interface EmptyStateProps {
  title: string;
  message?: string;
}

export function EmptyState({ title, message }: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 px-6 py-14 text-center">
      <p className="text-lg font-semibold text-slate-200">{title}</p>
      {message ? <p className="mt-2 text-sm text-slate-400">{message}</p> : null}
    </div>
  );
}
