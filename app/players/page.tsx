import { getPublicPlayers } from "../actions/players";
import PublicPlayersList from "./PublicPlayersList";

export const metadata = {
  title: "Player Lists | Hurlung Premier League",
  description:
    "View registered HPL players, the team that bought them, and the auction price.",
};

export default async function PlayersPage() {
  const result = await getPublicPlayers();

  if (!result.success) {
    return (
      <div className="min-h-screen bg-linear-to-br from-[#071A2E] to-[#0b2c4d] px-6 py-24 text-center text-white">
        <p className="text-lg text-white/70">
          {result.message || "Unable to load player lists right now."}
        </p>
      </div>
    );
  }

  return (
    <PublicPlayersList
      players={result.players}
      seasonName={result.season?.seasonName}
      seasonNumber={result.season?.seasonNumber}
    />
  );
}
