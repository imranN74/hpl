"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { PublicPlayer } from "@/app/actions/players";

type FilterTab = "ALL" | "SOLD" | "UNSOLD";

export default function PublicPlayersList({
  players,
  seasonName,
  seasonNumber,
}: {
  players: PublicPlayer[];
  seasonName?: string | null;
  seasonNumber?: number | null;
}) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<FilterTab>("ALL");
  const [selectedPlayer, setSelectedPlayer] = useState<PublicPlayer | null>(
    null
  );

  const filteredPlayers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return players.filter((player) => {
      if (tab === "SOLD" && !player.teamName) return false;
      if (tab === "UNSOLD" && player.teamName) return false;

      if (!query) return true;

      return (
        player.name.toLowerCase().includes(query) ||
        player.role.toLowerCase().includes(query) ||
        player.panchayat.toLowerCase().includes(query) ||
        (player.teamName || "").toLowerCase().includes(query)
      );
    });
  }, [players, search, tab]);

  const soldCount = players.filter((player) => player.teamName).length;

  return (
    <div className="min-h-screen bg-linear-to-br from-[#071A2E] to-[#0b2c4d] px-4 py-24 text-white">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="px-1">
          <p className="text-sm text-yellow-400/80 font-semibold tracking-wide uppercase">
            View only
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold text-yellow-400 mt-1">
            Player Lists
          </h1>
          <p className="text-sm text-white/70 mt-2">
            {seasonName || `Season ${seasonNumber ?? ""}`} registered players,
            the team that bought them, and the auction price.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Players" value={players.length} />
          <StatCard label="Sold" value={soldCount} />
          <StatCard label="Unsold" value={players.length - soldCount} />
        </div>

        <div className="flex flex-col md:flex-row gap-4 justify-between">
          <div className="flex gap-2 bg-[#071A2E]/70 p-1 rounded-xl">
            {(
              [
                ["ALL", "All Players"],
                ["SOLD", "Sold"],
                ["UNSOLD", "Unsold"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setTab(value)}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition ${
                  tab === value
                    ? "bg-yellow-400 text-black"
                    : "text-white hover:bg-white/10"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search
              className="absolute left-3 top-2.5 text-white/50"
              size={18}
            />
            <Input
              placeholder="Search name, role, panchayat or team..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-[#071A2E]/70 border-white/10 text-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#071A2E]/70">
          <table className="min-w-full text-sm">
            <thead className="bg-[#0b2c4d] text-yellow-400">
              <tr>
                <th className="px-3 py-3 text-left">Sr No</th>
                <th className="px-3 py-3 text-left">Player</th>
                <th className="px-3 py-3 text-left hidden sm:table-cell">
                  Role
                </th>
                <th className="px-3 py-3 text-left hidden md:table-cell">
                  Panchayat
                </th>
                <th className="px-3 py-3 text-left">Bought By</th>
                <th className="px-3 py-3 text-left">Price</th>
              </tr>
            </thead>
            <tbody>
              {filteredPlayers.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-white/60"
                  >
                    No players found
                  </td>
                </tr>
              )}

              {filteredPlayers.map((player, index) => (
                <tr
                  key={player.id}
                  onClick={() => setSelectedPlayer(player)}
                  className="border-t border-white/10 hover:bg-white/5 cursor-pointer"
                >
                  <td className="px-3 py-3">{index + 1}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      {player.photoUrl ? (
                        <img
                          src={player.photoUrl}
                          alt={player.name}
                          className="h-10 w-10 rounded-full object-cover border border-white/10"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-yellow-400/20 text-yellow-400 flex items-center justify-center font-bold uppercase">
                          {player.name.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="font-semibold capitalize">{player.name}</p>
                        <p className="text-xs text-white/50 capitalize sm:hidden">
                          {player.role}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 capitalize hidden sm:table-cell">
                    {player.role}
                  </td>
                  <td className="px-3 py-3 capitalize hidden md:table-cell">
                    {player.panchayat}
                  </td>
                  <td className="px-3 py-3 capitalize">
                    {player.teamName ? (
                      <span className="text-yellow-300">{player.teamName}</span>
                    ) : (
                      <span className="text-white/50">Unsold</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {player.price ? (
                      <span className="font-semibold text-green-400">
                        ₹{player.price.toLocaleString("en-IN")}
                      </span>
                    ) : (
                      <span className="text-white/50">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedPlayer && (
        <PublicPlayerDetails
          player={selectedPlayer}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#071A2E]/70 px-4 py-3 text-center">
      <p className="text-2xl font-extrabold text-yellow-400">{value}</p>
      <p className="text-xs text-white/60 mt-1">{label}</p>
    </div>
  );
}

function PublicPlayerDetails({
  player,
  onClose,
}: {
  player: PublicPlayer;
  onClose: () => void;
}) {
  const details = [
    { label: "Father", value: player.fatherName },
    { label: "Age", value: String(player.age) },
    { label: "Role", value: player.role },
    { label: "Panchayat", value: player.panchayat },
    { label: "Batting", value: player.battingStyle || "—" },
    { label: "Bowling", value: player.bowlingStyle || "—" },
    { label: "Bought By", value: player.teamName || "Unsold" },
    {
      label: "Price",
      value: player.price
        ? `₹${player.price.toLocaleString("en-IN")}`
        : "—",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-linear-to-br from-slate-900 via-slate-800 to-slate-900 border border-yellow-400/20 text-white relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/60 hover:text-white hover:bg-white/10 rounded-full w-8 h-8 flex items-center justify-center"
        >
          ✕
        </button>

        <div className="p-6">
          <div className="flex flex-col items-center gap-3 pb-5 border-b border-white/10">
            {player.photoUrl ? (
              <img
                src={player.photoUrl}
                alt={player.name}
                className="h-28 w-28 rounded-full object-cover border-4 border-yellow-400/40"
              />
            ) : (
              <div className="h-28 w-28 rounded-full bg-yellow-400/20 text-yellow-400 flex items-center justify-center text-4xl font-bold uppercase">
                {player.name.charAt(0)}
              </div>
            )}
            <h2 className="text-2xl font-bold capitalize text-yellow-400">
              {player.name}
            </h2>
            <p className="text-xs uppercase tracking-wide text-white/50">
              View only
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {details.map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-white/5 border border-white/10 px-3 py-3"
              >
                <p className="text-[11px] uppercase tracking-wider text-white/50">
                  {item.label}
                </p>
                <p className="mt-1 font-semibold capitalize">{item.value}</p>
              </div>
            ))}
          </div>

          <button
            onClick={onClose}
            className="mt-6 w-full bg-yellow-400 text-black font-bold py-3 rounded-xl hover:bg-yellow-300 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
