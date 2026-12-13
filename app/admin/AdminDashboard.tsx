"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Search, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  approvePlayerPayment,
  deletePlayer,
  getPlayersForAdmin,
  rejectPlayerPayment,
  type AdminPaymentTab,
} from "../actions/players";

type AdminPlayer = {
  id: string;
  name: string;
  fatherName: string;
  phone: string;
  age: number;
  role: string;
  panchayat: string;
  photoUrl: string | null;
  payment: boolean;
  paymentStatus: "PENDING" | "APPROVED" | "REJECTED";
  paymentScreenshot: string | null;
  paymentRejectionReason: string | null;
  createdAt: string | Date;
};

const TABS: { key: AdminPaymentTab; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "PENDING", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
];

function statusBadgeClass(status: AdminPlayer["paymentStatus"]) {
  switch (status) {
    case "APPROVED":
      return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
    case "PENDING":
      return "bg-amber-500/20 text-amber-300 border-amber-500/40";
    case "REJECTED":
      return "bg-red-500/20 text-red-300 border-red-500/40";
    default:
      return "bg-white/10 text-white/70 border-white/20";
  }
}

export default function AdminDashboard({
  seasonId,
  seasonLabel,
}: {
  seasonId: string;
  seasonLabel: string;
}) {
  const [activeTab, setActiveTab] = useState<AdminPaymentTab>("PENDING");
  const [search, setSearch] = useState("");
  const [players, setPlayers] = useState<AdminPlayer[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<AdminPlayer | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [screenshotOpen, setScreenshotOpen] = useState(false);
  const [imagePreview, setImagePreview] = useState<{
    url: string;
    alt: string;
  } | null>(null);

  const fetchPlayers = async () => {
    setLoading(true);
    const res = await getPlayersForAdmin({
      seasonId,
      tab: activeTab,
      search,
    });
    if (res.success) {
      setPlayers(res.players as AdminPlayer[]);
    } else {
      toast.error(res.message || "Failed to load players");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPlayers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, search, seasonId]);

  const handleApprove = async () => {
    if (!selected) return;
    setActionLoading(true);
    const res = await approvePlayerPayment(selected.id);
    setActionLoading(false);

    if (!res.success) {
      toast.error(res.message);
      return;
    }

    toast.success(res.message);
    setSelected(null);
    setRejectionReason("");
    fetchPlayers();
  };

  const handleReject = async () => {
    if (!selected) return;
    setActionLoading(true);
    const res = await rejectPlayerPayment({
      playerId: selected.id,
      reason: rejectionReason,
    });
    setActionLoading(false);

    if (!res.success) {
      toast.error(res.message);
      return;
    }

    toast.success(res.message);
    setSelected(null);
    setRejectionReason("");
    fetchPlayers();
  };

  const handleDelete = async (playerId: string, playerName: string) => {
    const confirmed = window.confirm(
      `Delete player "${playerName}"? They will be removed from all lists.`
    );
    if (!confirmed) return;

    setActionLoading(true);
    const res = await deletePlayer(playerId);
    setActionLoading(false);

    if (!res.success) {
      toast.error(res.message);
      return;
    }

    toast.success(res.message);
    setSelected(null);
    setRejectionReason("");
    fetchPlayers();
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-[#071A2E] to-[#0b2c4d] p-1 md:p-6 text-white">
      <div className="max-w-7xl mx-auto space-y-6 mt-16 md:mt-11">
        <div className="px-2">
          <h1 className="text-3xl font-extrabold text-yellow-400">
            Admin Dashboard
          </h1>
          <p className="text-sm text-white/70">
            Player registrations & payment approval • {seasonLabel}
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-4 justify-between">
          <div className="flex flex-wrap gap-2 bg-[#071A2E]/70 p-1 rounded-xl">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                  activeTab === tab.key
                    ? "bg-yellow-400 text-[#071A2E]"
                    : "text-white/80 hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, panchayat..."
              className="pl-9 bg-white/10 border-white/20 text-white placeholder:text-white/40"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#071A2E]/50">
          <table className="w-full text-sm">
            <thead className="bg-white/5 text-left text-white/70">
              <tr>
                <th className="p-3 w-14">Sr No</th>
                <th className="p-3">Player</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Role</th>
                <th className="p-3">Registered</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-white/60">
                    Loading players...
                  </td>
                </tr>
              ) : players.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-white/60">
                    No players found
                  </td>
                </tr>
              ) : (
                players.map((player, index) => (
                  <tr
                    key={player.id}
                    className="border-t border-white/10 hover:bg-white/5"
                  >
                    <td className="p-3 text-white/70 font-medium">
                      {index + 1}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={!player.photoUrl}
                          onClick={() => {
                            if (!player.photoUrl) return;
                            setImagePreview({
                              url: player.photoUrl,
                              alt: player.name,
                            });
                          }}
                          className={`relative h-10 w-10 rounded-full overflow-hidden bg-white/10 shrink-0 ${
                            player.photoUrl
                              ? "cursor-pointer ring-offset-2 ring-offset-[#071A2E] hover:ring-2 hover:ring-yellow-400/70"
                              : "cursor-default"
                          }`}
                          title={
                            player.photoUrl ? "Tap to preview photo" : undefined
                          }
                        >
                          {player.photoUrl ? (
                            <Image
                              src={player.photoUrl}
                              alt={player.name}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white/50">
                              {player.name.charAt(0)}
                            </span>
                          )}
                        </button>
                        <div>
                          <p className="font-semibold">{player.name}</p>
                          <p className="text-xs text-white/50">
                            {player.panchayat}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">{player.phone}</td>
                    <td className="p-3">{player.role}</td>
                    <td className="p-3 whitespace-nowrap">
                      {new Date(player.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                          player.paymentStatus
                        )}`}
                      >
                        {player.paymentStatus}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-yellow-400/50 text-yellow-400 hover:bg-yellow-400 hover:text-[#071A2E]"
                          onClick={() => {
                            setSelected(player);
                            setRejectionReason(
                              player.paymentRejectionReason || ""
                            );
                            setScreenshotOpen(false);
                          }}
                        >
                          Review
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={actionLoading}
                          onClick={() =>
                            handleDelete(player.id, player.name)
                          }
                          className="gap-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0b2c4d] border border-white/10 p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  disabled={!selected.photoUrl}
                  onClick={() => {
                    if (!selected.photoUrl) return;
                    setImagePreview({
                      url: selected.photoUrl,
                      alt: selected.name,
                    });
                  }}
                  className={`relative h-16 w-16 rounded-full overflow-hidden bg-white/10 shrink-0 border-2 border-yellow-400/40 ${
                    selected.photoUrl
                      ? "cursor-pointer hover:border-yellow-400"
                      : "cursor-default"
                  }`}
                  title={
                    selected.photoUrl ? "Tap to preview photo" : undefined
                  }
                >
                  {selected.photoUrl ? (
                    <Image
                      src={selected.photoUrl}
                      alt={selected.name}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-xl font-bold text-yellow-400/70">
                      {selected.name.charAt(0)}
                    </span>
                  )}
                </button>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-yellow-400 truncate">
                    {selected.name}
                  </h2>
                  <p className="text-sm text-white/60 truncate">
                    {selected.fatherName}
                  </p>
                  {selected.photoUrl && (
                    <p className="text-xs text-white/40 mt-0.5">
                      Tap photo to preview
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="text-white/60 hover:text-white shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-white/50">Phone Number</p>
                <p className="font-semibold tracking-wide">{selected.phone}</p>
              </div>
              <div>
                <p className="text-white/50">Age</p>
                <p>{selected.age}</p>
              </div>
              <div>
                <p className="text-white/50">Role</p>
                <p>{selected.role}</p>
              </div>
              <div>
                <p className="text-white/50">Panchayat</p>
                <p>{selected.panchayat}</p>
              </div>
              <div className="col-span-2">
                <p className="text-white/50">Registered</p>
                <p>{new Date(selected.createdAt).toLocaleString()}</p>
              </div>
              <div className="col-span-2">
                <p className="text-white/50">Payment Status</p>
                <span
                  className={`inline-flex mt-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass(
                    selected.paymentStatus
                  )}`}
                >
                  {selected.paymentStatus}
                </span>
              </div>
            </div>

            {selected.paymentScreenshot ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-white/70">Payment Screenshot</p>
                  <Button
                    size="sm"
                    className="bg-yellow-400 text-[#071A2E] hover:bg-yellow-300 font-semibold"
                    onClick={() => setScreenshotOpen((v) => !v)}
                  >
                    {screenshotOpen ? "Hide" : "View"} Screenshot
                  </Button>
                </div>
                {screenshotOpen && (
                  <button
                    type="button"
                    className="relative h-72 w-full rounded-xl overflow-hidden border border-white/10 bg-black/30 cursor-pointer hover:border-yellow-400/50"
                    onClick={() =>
                      setImagePreview({
                        url: selected.paymentScreenshot!,
                        alt: "Payment screenshot",
                      })
                    }
                    title="Tap to preview"
                  >
                    <Image
                      src={selected.paymentScreenshot}
                      alt="Payment screenshot"
                      fill
                      className="object-contain"
                      unoptimized
                    />
                  </button>
                )}
              </div>
            ) : (
              <p className="text-sm text-white/50">
                No payment screenshot uploaded yet.
              </p>
            )}

            {selected.paymentStatus === "REJECTED" &&
              selected.paymentRejectionReason && (
                <div className="rounded-lg border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">
                  Previous rejection reason: {selected.paymentRejectionReason}
                </div>
              )}

            {(selected.paymentStatus === "PENDING" ||
              selected.paymentStatus === "REJECTED") &&
              selected.paymentScreenshot && (
                <div className="space-y-3 pt-2 border-t border-white/10">
                  <div className="space-y-2">
                    <Label className="text-white/80">
                      Rejection reason (optional)
                    </Label>
                    <Textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g. Screenshot unclear / wrong amount"
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      disabled={actionLoading}
                      onClick={handleApprove}
                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white"
                    >
                      {actionLoading ? "Saving..." : "Approve Payment"}
                    </Button>
                    <Button
                      disabled={actionLoading}
                      onClick={handleReject}
                      variant="destructive"
                      className="flex-1"
                    >
                      Reject Payment
                    </Button>
                  </div>
                </div>
              )}

            {selected.paymentStatus === "APPROVED" && (
              <p className="text-sm text-emerald-300">
                This player&apos;s payment is approved and they appear in the
                auctioneer list.
              </p>
            )}

            <div className="pt-2 border-t border-white/10">
              <Button
                disabled={actionLoading}
                variant="destructive"
                onClick={() => handleDelete(selected.id, selected.name)}
                className="w-full gap-2"
              >
                <Trash2 className="h-4 w-4" />
                {actionLoading ? "Deleting..." : "Delete Player"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {imagePreview && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setImagePreview(null)}
        >
          <div
            className="relative max-w-3xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setImagePreview(null)}
              className="absolute -top-3 -right-1 z-10 bg-white/10 hover:bg-white/20 text-white rounded-full w-9 h-9 flex items-center justify-center"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="relative w-full max-h-[80vh] min-h-[240px] rounded-xl overflow-hidden border border-white/20 bg-black/40">
              <Image
                src={imagePreview.url}
                alt={imagePreview.alt}
                width={1200}
                height={1200}
                className="w-full max-h-[80vh] object-contain"
                unoptimized
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
