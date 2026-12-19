export default function Loading() {
  return (
    <div className="min-h-screen bg-linear-to-br from-[#071A2E] to-[#0b2c4d] px-6 py-24">
      <h1 className="text-center text-4xl font-bold text-yellow-400/60 mb-10">
        Loading Player Lists...
      </h1>
      <div className="max-w-7xl mx-auto space-y-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-16 rounded-xl bg-white/5 animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
