export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      {/* The MLAI kangaroo from their press kit has a transparent background, so it sits on a teal disc. */}
      <span className="size-10 shrink-0 overflow-hidden rounded-full bg-logo">
        <img src="/mlai-logo.png" alt="" width={40} height={40} className="size-full object-cover" />
      </span>
      <div className="leading-tight">
        <div className="text-base font-bold tracking-tight">Roo Passport</div>
        <div className="text-xs text-muted">MLAI volunteer demo</div>
      </div>
    </div>
  );
}
