export function StadiumBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden bg-[#050b18]"
    >
      <img
        src="/stadium.jpg"
        alt=""
        className="animate-slow-zoom h-full w-full object-cover object-center opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#050b18]/85 via-[#050b18]/70 to-[#061c18]/90" />
      <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />
      <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-lime-400/15 blur-3xl" />
    </div>
  );
}
