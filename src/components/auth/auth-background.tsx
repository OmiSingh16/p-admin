export function AuthBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#f4f7f2]">
      {/* Mesh gradient base */}
      <div className="min-h-screen flex items-center justify-center bg-[radial-gradient(ellipse_at_top,_#e6f7d4_0%,_#c8e6a8_100%)] p-4" />

      {/* Floating blurred orbs */}
      <div className="absolute -top-32 -left-32 h-[420px] w-[420px] rounded-full bg-lime-300/40 blur-3xl animate-pulse [animation-duration:8s]" />
      <div className="absolute top-1/3 -right-24 h-[360px] w-[360px] rounded-full bg-emerald-300/30 blur-3xl animate-pulse [animation-duration:10s] [animation-delay:2s]" />
      <div className="absolute -bottom-32 left-1/3 h-[380px] w-[380px] rounded-full bg-teal-200/40 blur-3xl animate-pulse [animation-duration:12s] [animation-delay:4s]" />

      {/* Subtle grid overlay */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(16,35,31,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,35,31,0.06) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage:
            "radial-gradient(ellipse at center, black 40%, transparent 80%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at center, black 40%, transparent 80%)",
        }}
      />
    </div>
  );
}