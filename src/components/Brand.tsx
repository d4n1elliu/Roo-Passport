export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      {/* The MLAI mascot from their press kit (mlai.au/press-kit/mascot-teal.png), scaled down. */}
      <img src="/mlai-mascot.png" alt="" width={35} height={40} className="h-10 w-auto shrink-0" />
      <div className="leading-tight">
        <div className="text-base font-bold tracking-tight">Roo Passport</div>
        <div className="text-xs text-muted">MLAI volunteer demo</div>
      </div>
    </div>
  );
}
