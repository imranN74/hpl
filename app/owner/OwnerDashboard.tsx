"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, BadgeInfo } from "lucide-react";
import { getPlayersForOwner, getOwnerTotalSpent } from "../actions/players";
import { PlayerDetailsModal } from "@/components/PlayerDetailModal";

export type Player = {
  id: string;
  name: string;
  phone: string;
  role: string;
  panchayat: string;
  photoUrl?: string | null;
  teamId?: string | null;
  fatherName: string;
  price?: number | null;
};

type TabType = "ALL" | "UNSOLD" | "YOUR";

export default function OwnerDashboardClient({
  seasonId,
  ownerTeamId,
  auctionDate,
}: {
  seasonId: string;
  ownerTeamId: string;
  auctionDate: Date;
}) {
  const [activeTab, setActiveTab] = useState<TabType>("ALL");
  const [search, setSearch] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAuctionOver, setIsAuctionOver] = useState(false);
  const [noPlayersBought, setNoPlayersBought] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [totalSpent, setTotalSpent] = useState(0);
  const [playersBought, setPlayersBought] = useState(0);
  const [spendingLoading, setSpendingLoading] = useState(true);

  /* ---------- auction status ---------- */
  useEffect(() => {
    setIsAuctionOver(new Date() > new Date(auctionDate));
  }, [auctionDate]);

  /* ---------- total money spent on players bought by this owner ---------- */
  useEffect(() => {
    async function fetchTotalSpent() {
      setSpendingLoading(true);
      const res = await getOwnerTotalSpent(seasonId);

      if (res.success) {
        setTotalSpent(res.totalSpent);
        setPlayersBought(res.playersBought);
      }

      setSpendingLoading(false);
    }

    fetchTotalSpent();
  }, [seasonId]);

  /* ---------- fetch players ---------- */
  useEffect(() => {
    async function fetchPlayers() {
      setLoading(true);
      setPlayers([]);
      setNoPlayersBought(false);

      const res = await getPlayersForOwner({
        seasonId,
        tab: activeTab,
        ownerTeamId,
        search,
      });

      if (res.success) {
        setPlayers(res.players);
        setNoPlayersBought(Boolean(res.noPlayersBought));
      }

      setLoading(false);
    }

    fetchPlayers();
  }, [activeTab, search, seasonId, ownerTeamId]);

  return (
    <div className="min-h-screen bg-linear-to-br from-[#071A2E] to-[#0b2c4d] p-1 md:p-6 text-white">
      <div className="max-w-7xl mx-auto space-y-6 mt-16 md:mt-11">
        {/* HEADER */}
        <div className="px-2">
          <h1 className="text-3xl font-extrabold text-yellow-400">
            Owner Dashboard
          </h1>
          <p className="text-sm text-white/70">
            Player auction & team management
          </p>
        </div>

        {/* TOTAL SPENT */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-1">
          <div className="rounded-xl border border-yellow-400/30 bg-[#071A2E]/70 px-4 py-4">
            <p className="text-sm text-white/70">Total Amount Spent on Players</p>
            <p className="mt-1 text-2xl md:text-3xl font-extrabold text-yellow-400">
              {spendingLoading
                ? "..."
                : `₹${totalSpent.toLocaleString("en-IN")}`}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#071A2E]/70 px-4 py-4">
            <p className="text-sm text-white/70">Players Bought</p>
            <p className="mt-1 text-2xl md:text-3xl font-extrabold text-white">
              {spendingLoading ? "..." : playersBought}
            </p>
          </div>
        </div>

        {/* CONTROLS */}
        <div className="flex flex-col md:flex-row gap-4 justify-between">
          <div className="flex gap-2 bg-[#071A2E]/70 p-1 rounded-xl">
            <TabButton
              active={activeTab === "ALL"}
              onClick={() => setActiveTab("ALL")}
            >
              All Players
            </TabButton>

            <TabButton
              active={activeTab === "UNSOLD"}
              onClick={() => setActiveTab("UNSOLD")}
              disabled={!isAuctionOver}
            >
              Unsold Players
            </TabButton>

            <TabButton
              active={activeTab === "YOUR"}
              onClick={() => setActiveTab("YOUR")}
            >
              Your Players
            </TabButton>
          </div>

          <div className="relative w-full px-1 md:px-0 md:w-72">
            <Search
              className="absolute left-3 top-2.5 text-white/50"
              size={18}
            />
            <Input
              placeholder="Search by player name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 bg-[#071A2E]/70 border-white/10"
            />
          </div>
        </div>

        {/* INFO STATES */}
        {activeTab === "UNSOLD" && !isAuctionOver && (
          <Info text="Auction is still ongoing. Unsold players will appear after auction ends." />
        )}

        {activeTab === "YOUR" && noPlayersBought && !loading && (
          <Info text="No player bought yet." />
        )}

        {/* TABLE */}
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#071A2E]/70">
          <table className="min-w-full text-sm">
            <thead className="bg-[#0b2c4d] text-yellow-400">
              <tr>
                <th className="px-2 py-3 text-left">Sr No</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Phone</th>

                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left hidden md:block">
                  Panchayat
                </th>
                {activeTab === "YOUR" && (
                  <th className="px-4 py-3 text-left">Price</th>
                )}
                <th className="px-4 py-3 text-center">Info</th>
              </tr>
            </thead>

            <tbody>
              {!loading && players.length === 0 && (
                <tr>
                  <td
                    colSpan={activeTab === "YOUR" ? 7 : 6}
                    className="px-4 py-6 text-center text-white/60"
                  >
                    No players found
                  </td>
                </tr>
              )}

              {players.map((p, index) => (
                <tr
                  key={p.id}
                  className="border-t border-white/10 hover:bg-white/5"
                >
                  <td className="px-1 py-3 font-medium capitalize">
                    {index + 1}
                  </td>
                  <td className="px-2 py-3 font-medium capitalize">{p.name}</td>
                  <td className="px-2 py-3">{p.phone}</td>
                  <td className="px-2 py-3 capitalize">{p.role}</td>
                  <td className="px-2 py-3 hidden md:block capitalize">
                    {p.panchayat}
                  </td>
                  {activeTab === "YOUR" && (
                    <td className="px-4 py-3 font-semibold text-yellow-400">
                      {p.price != null
                        ? `₹${p.price.toLocaleString("en-IN")}`
                        : "-"}
                    </td>
                  )}
                  <td className="px-4 py-3 text-center">
                    <button
                      title="info"
                      className="cursor-pointer"
                      onClick={() => setSelectedPlayer(p)}
                    >
                      <BadgeInfo color="#b3a232" />
                    </button>
                  </td>
                </tr>
              ))}

              {loading && (
                <tr>
                  <td
                    colSpan={activeTab === "YOUR" ? 7 : 6}
                    className="px-4 py-6 text-center text-white/50"
                  >
                    Loading players...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PLAYER DETAILS MODAL */}
      {selectedPlayer && (
        <PlayerDetailsModal
          player={selectedPlayer}
          auctionDate={auctionDate}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </div>
  );
}

/* ---------- helpers ---------- */
function TabButton({
  active,
  children,
  onClick,
  disabled,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      onClick={onClick}
      disabled={disabled}
      variant="ghost"
      className={`px-4 py-2 font-semibold ${
        active ? "bg-yellow-400 text-black" : "text-white"
      } ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
    >
      {children}
    </Button>
  );
}

function Info({ text }: { text: string }) {
  return (
    <div className="rounded-lg bg-yellow-400/10 border border-yellow-400/30 px-4 py-3 text-yellow-300 text-sm">
      {text}
    </div>
  );
}
