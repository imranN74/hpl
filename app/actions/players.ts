"use server";

import prisma from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";
import { getCurrentAccount } from "@/lib/auth";
import { isRegistrationClosed } from "@/lib/registration";

export interface PlayerInput {
  name: string;
  fatherName: string;
  phone: string;
  role: string;
  battingStyle?: string;
  bowlingStyle?: string;
  age: string;
  address: string;
  panchayat: string;
  seasonId: string;
}

export async function playerRegistration(formData: FormData) {
  try {
    /* ===================== EXTRACT DATA ===================== */
    const name = formData.get("name") as string;
    const fatherName = formData.get("fatherName") as string;
    const phone = formData.get("phone") as string;
    const role = formData.get("role") as string;
    const age = formData.get("age") as string;
    const address = formData.get("address") as string;
    const panchayat = formData.get("panchayat") as string;
    const seasonId = formData.get("seasonId") as string;

    const battingStyle = (formData.get("battingStyle") as string) || null;
    const bowlingStyle = (formData.get("bowlingStyle") as string) || null;

    const photo = formData.get("photo") as File;

    /* ===================== VALIDATION ===================== */
    if (
      !name ||
      !fatherName ||
      !phone ||
      !role ||
      !age ||
      !address ||
      !panchayat ||
      !seasonId ||
      !photo
    ) {
      return { success: false, message: "All required fields must be filled" };
    }

    const ageNumber = parseInt(age);
    if (isNaN(ageNumber)) {
      return { success: false, message: "Invalid age" };
    }

    const season = await prisma.season.findUnique({
      where: { id: seasonId },
      select: { auctionDate: true, isActive: true },
    });

    if (!season || !season.isActive) {
      return { success: false, message: "No active season available" };
    }

    if (isRegistrationClosed(season.auctionDate)) {
      return { success: false, message: "Registration is closed" };
    }

    /* ===================== DUPLICATE CHECK ===================== */
    const existingPlayer = await prisma.player.findFirst({
      where: {
        phone,
        seasonId,
        isActive: true,
      },
    });

    if (existingPlayer) {
      return {
        success: false,
        message: "Player already registered for this season",
      };
    }

    /* ===================== CLOUDINARY UPLOAD ===================== */
    const bytes = await photo.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = `data:${photo.type};base64,${buffer.toString("base64")}`;

    const uploadResult = await cloudinary.uploader.upload(base64, {
      folder: "hpl/players_image",
      resource_type: "image",
    });

    const registrationData = {
      name,
      fatherName,
      phone,
      age: ageNumber,
      role,
      battingStyle,
      bowlingStyle,
      panchayat,
      address,
      photoUrl: uploadResult.secure_url,
      seasonId,
    };

    const existingPending = await prisma.pendingRegistration.findFirst({
      where: { phone, seasonId },
    });

    // Resume / refresh incomplete registration instead of creating a duplicate
    if (existingPending) {
      const pending = await prisma.pendingRegistration.update({
        where: { id: existingPending.id },
        data: registrationData,
      });

      return {
        success: true,
        message: "Continue to payment to complete registration",
        playerId: pending.id,
      };
    }

    /* ===================== PENDING SAVE (no Player until payment proof) ===================== */
    const pending = await prisma.pendingRegistration.create({
      data: registrationData,
    });

    return {
      success: true,
      message: "Continue to payment to complete registration",
      playerId: pending.id,
    };
  } catch (error: any) {
    console.error("playerRegistration error:", error);

    return {
      success: false,
      message: "Registration failed",
    };
  }
}

//______PLAYER LIST_____
export type PlayerTab = "ALL" | "UNSOLD" | "YOUR";

export type GetPlayersResponse = {
  success: boolean;
  message?: string;
  players: {
    id: string;
    name: string;
    phone: string;
    role: string;
    panchayat: string;
    teamId?: string | null;
    fatherName: string;
    price?: number | null;
  }[];
  isAuctionOver: boolean;
  noPlayersBought?: boolean;
};

export async function getPlayersForOwner({
  seasonId,
  tab,
  ownerTeamId,
  search,
}: {
  seasonId: string;
  tab: PlayerTab;
  ownerTeamId?: string;
  search?: string;
}): Promise<GetPlayersResponse> {
  try {
    /* ================= SEASON ================= */
    const season = await prisma.season.findUnique({
      where: { id: seasonId },
      select: {
        auctionDate: true,
      },
    });

    if (!season) {
      return {
        success: false,
        message: "Season not found",
        players: [],
        isAuctionOver: false,
      };
    }

    /* ================= AUCTION STATUS ================= */
    const isAuctionOver = new Date() > season.auctionDate;

    /* ================= BASE FILTER ================= */
    const baseWhere: any = {
      seasonId,
      isActive: true,
    };

    // 🔍 Optional search (SERVER SIDE)
    if (search?.trim()) {
      baseWhere.name = {
        contains: search.trim(),
        mode: "insensitive",
      };
    }

    /* ================= ALL PLAYERS ================= */
    if (tab === "ALL") {
      const players = await prisma.player.findMany({
        where: baseWhere,
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          phone: true,
          photoUrl: true,
          role: true,
          panchayat: true,
          teamId: true,
          fatherName: true,
        },
      });

      return {
        success: true,
        players,
        isAuctionOver,
      };
    }

    /* ================= UNSOLD PLAYERS ================= */
    if (tab === "UNSOLD") {
      // ❗ Auction still running → UNSOLD hidden
      if (!isAuctionOver) {
        return {
          success: true,
          players: [],
          isAuctionOver: false,
        };
      }

      const players = await prisma.player.findMany({
        where: {
          ...baseWhere,
          teamId: null, // ✅ UNSOLD
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          phone: true,
          role: true,
          panchayat: true,
          teamId: true,
          fatherName: true,
        },
      });

      return {
        success: true,
        players,
        isAuctionOver: true,
      };
    }

    /* ================= YOUR PLAYERS ================= */
    if (tab === "YOUR") {
      const players = await prisma.player.findMany({
        where: {
          ...baseWhere,
          teamId: ownerTeamId, // ✅ SOLD TO THIS OWNER (JWT-verified)
        },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          phone: true,
          role: true,
          panchayat: true,
          teamId: true,
          fatherName: true,
          price: true,
        },
      });

      return {
        success: true,
        players,
        isAuctionOver,
        noPlayersBought: players.length === 0,
      };
    }

    return {
      success: false,
      message: "Invalid tab",
      players: [],
      isAuctionOver,
    };
  } catch (error) {
    console.error("getPlayersForOwner error:", error);
    return {
      success: false,
      message: "Something went wrong",
      players: [],
      isAuctionOver: false,
    };
  }
}

//______OWNER TOTAL SPENT ON PLAYERS____________

export async function getOwnerTotalSpent(seasonId: string) {
  try {
    const account = await getCurrentAccount();

    if (!account.isLoggedIn || account.accountType !== "OWNER") {
      return {
        success: false,
        message: "Unauthorized",
        totalSpent: 0,
        playersBought: 0,
      };
    }

    const ownerTeamId = account.owner.teamId;

    if (!seasonId || !ownerTeamId) {
      return {
        success: false,
        message: "Season or team not found",
        totalSpent: 0,
        playersBought: 0,
      };
    }

    const result = await prisma.player.aggregate({
      where: {
        seasonId,
        isActive: true,
        teamId: ownerTeamId,
      },
      _sum: { price: true },
      _count: { _all: true },
    });

    return {
      success: true,
      totalSpent: result._sum.price ?? 0,
      playersBought: result._count._all,
    };
  } catch (error) {
    console.error("getOwnerTotalSpent error:", error);
    return {
      success: false,
      message: "Failed to calculate total amount spent",
      totalSpent: 0,
      playersBought: 0,
    };
  }
}

//______ASSIGN_TEAM TO PLAYERS_____________

export async function assignPlayerToTeam({
  playerId,
  teamId,
  price,
}: {
  playerId: string;
  teamId: string;
  price: number;
}) {
  try {
    if (!price || price <= 0) {
      return {
        success: false,
        message: "Invalid player price",
      };
    }

    const player = await prisma.player.findFirst({
      where: { id: playerId, isActive: true },
    });

    if (!player) {
      return {
        success: false,
        message: "Player not found",
      };
    }

    await prisma.player.update({
      where: { id: playerId },
      data: {
        teamId,
        price: Number(price),
      },
    });

    return {
      success: true,
    };
  } catch (error) {
    console.error("assignPlayerToTeam error:", error);
    return {
      success: false,
      message: "Failed to assign player",
    };
  }
}

//__PLAYERS FOR AUCTION___

export type AuctionTab = "ALL" | "SOLD" | "UNSOLD";

export async function getPlayersForAuction({
  seasonId,
  tab,
  search,
}: {
  seasonId: string;
  tab: AuctionTab;
  search?: string;
}) {
  try {
    const where: any = {
      seasonId,
      isActive: true,
      payment: true,
    };

    /* -------- SEARCH -------- */
    if (search?.trim()) {
      where.OR = [
        {
          name: {
            contains: search.trim(),
            mode: "insensitive",
          },
        },
        {
          phone: {
            contains: search.trim(),
            mode: "insensitive",
          },
        },
        {
          panchayat: {
            contains: search.trim(),
            mode: "insensitive",
          },
        },
      ];
    }

    /* -------- TAB CONDITIONS -------- */
    if (tab === "SOLD") {
      where.teamId = { not: null };
    }

    if (tab === "ALL") {
      where.teamId = null;
    }

    const players = await prisma.player.findMany({
      where,
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        photoUrl: true,
        name: true,
        phone: true,
        panchayat: true,
        teamId: true,
        role: true,
        price: true,
        fatherName: true,
      },
    });

    return {
      success: true,
      players,
    };
  } catch (error) {
    console.error("getPlayersForAuction error:", error);
    return {
      success: false,
      message: "Failed to fetch players",
      players: [],
    };
  }
}

//__UPDATE  IMAGE____________

export async function updatePlayerPhoto(formData: FormData) {
  try {
    const photo = formData.get("photo") as File;
    const playerId = formData.get("playerId") as string;

    if (!photo || !playerId) {
      return { success: false, message: "Photo and player ID required" };
    }

    const existing = await prisma.player.findFirst({
      where: { id: playerId, isActive: true },
    });
    if (!existing) {
      return { success: false, message: "Player not found" };
    }

    // Upload to Cloudinary
    const bytes = await photo.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = `data:${photo.type};base64,${buffer.toString("base64")}`;

    const uploadResult = await cloudinary.uploader.upload(base64, {
      folder: "hpl/players_image",
      resource_type: "image",
    });

    // Update player in database
    await prisma.player.update({
      where: { id: playerId },
      data: {
        photoUrl: uploadResult.secure_url,
      },
    });

    return {
      success: true,
      message: "Photo updated successfully",
      photoUrl: uploadResult.secure_url,
    };
  } catch (error) {
    console.error("updatePlayerPhoto error:", error);
    return {
      success: false,
      message: "Failed to update photo",
    };
  }
}

//______UPDATE PHONE____________

export async function updatePlayerPhone({
  playerId,
  phone,
}: {
  playerId: string;
  phone: string;
}) {
  try {
    if (!playerId || !phone || phone.length !== 10) {
      return { success: false, message: "Invalid phone number" };
    }

    const target = await prisma.player.findFirst({
      where: { id: playerId, isActive: true },
    });
    if (!target) {
      return { success: false, message: "Player not found" };
    }

    // Check if phone already exists for another active player
    const existingPlayer = await prisma.player.findFirst({
      where: {
        phone,
        id: { not: playerId },
        isActive: true,
      },
    });

    if (existingPlayer) {
      return {
        success: false,
        message: "Phone number already registered to another player",
      };
    }

    await prisma.player.update({
      where: { id: playerId },
      data: { phone },
    });

    return {
      success: true,
      message: "Phone number updated successfully",
    };
  } catch (error) {
    console.error("updatePlayerPhone error:", error);
    return {
      success: false,
      message: "Failed to update phone number",
    };
  }
}

//___UPDATE ROLE____________

export async function updatePlayerRole({
  playerId,
  role,
}: {
  playerId: string;
  role: string;
}) {
  try {
    const validRoles = ["batsman", "bowler", "all-rounder", "wicket-keeper"];

    if (!playerId || !role || !validRoles.includes(role.toLowerCase())) {
      return { success: false, message: "Invalid role selected" };
    }

    const target = await prisma.player.findFirst({
      where: { id: playerId, isActive: true },
    });
    if (!target) {
      return { success: false, message: "Player not found" };
    }

    await prisma.player.update({
      where: { id: playerId },
      data: { role: role.toLowerCase() },
    });

    return {
      success: true,
      message: "Role updated successfully",
      role: role.toLowerCase(),
    };
  } catch (error) {
    console.error("updatePlayerRole error:", error);
    return {
      success: false,
      message: "Failed to update role",
    };
  }
}

//___SOLD PLAYER UPDATE_________

export async function updateSoldPlayer({
  playerId,
  teamId,
  price,
}: {
  playerId: string;
  teamId: string;
  price: number;
}) {
  try {
    if (!playerId || !teamId || !price || price <= 0) {
      return {
        success: false,
        message: "Invalid input. Please provide valid player, team, and price.",
      };
    }

    const existingPlayer = await prisma.player.findFirst({
      where: { id: playerId, isActive: true },
    });

    if (!existingPlayer) {
      return {
        success: false,
        message: "Player not found",
      };
    }

    const teamExists = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!teamExists) {
      return {
        success: false,
        message: "Team not found",
      };
    }

    await prisma.player.update({
      where: { id: playerId },
      data: {
        teamId,
        price,
      },
    });

    return {
      success: true,
      message: "Player updated successfully",
    };
  } catch (error) {
    console.error("updateSoldPlayer error:", error);
    return {
      success: false,
      message: "Failed to update player",
    };
  }
}

//______PAYMENT PROOF SUBMISSION____________

export async function submitPaymentProof(formData: FormData) {
  try {
    const playerId = formData.get("playerId") as string;
    const screenshot = formData.get("screenshot") as File;

    if (!playerId || !screenshot) {
      return {
        success: false,
        message: "Player ID and payment screenshot are required",
      };
    }

    const bytes = await screenshot.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = `data:${screenshot.type};base64,${buffer.toString("base64")}`;

    const uploadResult = await cloudinary.uploader.upload(base64, {
      folder: "hpl/payment_screenshots",
      resource_type: "image",
    });

    /* ===== New registration: create Player only after screenshot ===== */
    const pending = await prisma.pendingRegistration.findUnique({
      where: { id: playerId },
    });

    if (pending) {
      const pendingSeason = await prisma.season.findUnique({
        where: { id: pending.seasonId },
        select: { auctionDate: true },
      });

      if (isRegistrationClosed(pendingSeason?.auctionDate)) {
        return { success: false, message: "Registration is closed" };
      }

      const existingPlayer = await prisma.player.findFirst({
        where: {
          phone: pending.phone,
          seasonId: pending.seasonId,
          isActive: true,
        },
      });

      if (existingPlayer) {
        return {
          success: false,
          message: "Player already registered for this season",
        };
      }

      const player = await prisma.player.create({
        data: {
          name: pending.name,
          fatherName: pending.fatherName,
          phone: pending.phone,
          age: pending.age,
          role: pending.role,
          battingStyle: pending.battingStyle,
          bowlingStyle: pending.bowlingStyle,
          panchayat: pending.panchayat,
          address: pending.address,
          photoUrl: pending.photoUrl,
          termsAccepted: true,
          payment: false,
          paymentStatus: "PENDING",
          paymentScreenshot: uploadResult.secure_url,
          paymentRejectionReason: null,
          season: {
            connect: { id: pending.seasonId },
          },
        },
      });

      await prisma.pendingRegistration.delete({
        where: { id: pending.id },
      });

      return {
        success: true,
        message: "Payment proof submitted successfully",
        playerId: player.id,
      };
    }

    /* ===== Existing player (e.g. rejected re-upload) ===== */
    const player = await prisma.player.findUnique({
      where: { id: playerId },
    });

    if (!player || !player.isActive) {
      return { success: false, message: "Player not found" };
    }

    if (player.paymentStatus === "APPROVED") {
      return {
        success: false,
        message: "Payment already approved",
      };
    }

    if (player.paymentStatus === "PENDING") {
      return {
        success: false,
        message: "Payment proof already submitted and pending review",
      };
    }

    await prisma.player.update({
      where: { id: playerId },
      data: {
        paymentScreenshot: uploadResult.secure_url,
        paymentStatus: "PENDING",
        payment: false,
        paymentRejectionReason: null,
      },
    });

    return {
      success: true,
      message: "Payment proof submitted successfully",
      playerId: player.id,
    };
  } catch (error) {
    console.error("submitPaymentProof error:", error);
    return {
      success: false,
      message: "Failed to submit payment proof",
    };
  }
}

export async function getPaymentPageData(playerId: string) {
  try {
    const paymentAdmin = await prisma.paymentAdmin.findFirst({
      orderBy: { createdAt: "desc" },
      select: {
        qrImageUrl: true,
        upiId: true,
        name: true,
        phone: true,
      },
    });

    if (!paymentAdmin) {
      return {
        success: false as const,
        message: "Payment details are not configured yet",
      };
    }

    /* Pending registration (form filled, payment not submitted yet) */
    const pending = await prisma.pendingRegistration.findUnique({
      where: { id: playerId },
    });

    if (pending) {
      const season = await prisma.season.findUnique({
        where: { id: pending.seasonId },
        select: {
          id: true,
          seasonName: true,
          seasonNumber: true,
          year: true,
          registrationFee: true,
          isActive: true,
          auctionDate: true,
        },
      });

      if (!season) {
        return { success: false as const, message: "Season not found" };
      }

      if (isRegistrationClosed(season.auctionDate)) {
        return { success: false as const, message: "Registration is closed" };
      }

      return {
        success: true as const,
        player: {
          id: pending.id,
          name: pending.name,
          phone: pending.phone,
          payment: false,
          paymentStatus: "UNPAID" as const,
          paymentScreenshot: null,
          paymentRejectionReason: null,
          season,
        },
        paymentAdmin,
        registrationFee: season.registrationFee,
      };
    }

    const player = await prisma.player.findFirst({
      where: { id: playerId, isActive: true },
      select: {
        id: true,
        name: true,
        phone: true,
        payment: true,
        paymentStatus: true,
        paymentScreenshot: true,
        paymentRejectionReason: true,
        season: {
          select: {
            id: true,
            seasonName: true,
            seasonNumber: true,
            year: true,
            registrationFee: true,
            isActive: true,
          },
        },
      },
    });

    if (!player) {
      return { success: false as const, message: "Player not found" };
    }

    return {
      success: true as const,
      player,
      paymentAdmin,
      registrationFee: player.season.registrationFee,
    };
  } catch (error) {
    console.error("getPaymentPageData error:", error);
    return {
      success: false as const,
      message: "Failed to load payment details",
    };
  }
}

//______ADMIN PLAYER LIST____________

export type AdminPaymentTab =
  | "ALL"
  | "PENDING"
  | "APPROVED"
  | "REJECTED";

export async function getPlayersForAdmin({
  seasonId,
  tab,
  search,
}: {
  seasonId: string;
  tab: AdminPaymentTab;
  search?: string;
}) {
  try {
    // Only players who submitted a payment screenshot (never show bare UNPAID)
    const where: any = {
      seasonId,
      isActive: true,
      paymentStatus: { not: "UNPAID" },
      paymentScreenshot: { not: null },
    };

    if (tab !== "ALL") {
      where.paymentStatus = tab;
    }

    if (search?.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: "insensitive" } },
        { phone: { contains: search.trim(), mode: "insensitive" } },
        { panchayat: { contains: search.trim(), mode: "insensitive" } },
      ];
    }

    const players = await prisma.player.findMany({
      where,
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        fatherName: true,
        phone: true,
        age: true,
        role: true,
        panchayat: true,
        photoUrl: true,
        payment: true,
        paymentStatus: true,
        paymentScreenshot: true,
        paymentRejectionReason: true,
        createdAt: true,
      },
    });

    return { success: true, players };
  } catch (error) {
    console.error("getPlayersForAdmin error:", error);
    return {
      success: false,
      message: "Failed to fetch players",
      players: [],
    };
  }
}

export async function approvePlayerPayment(playerId: string) {
  try {
    const account = await getCurrentAccount();

    if (
      !account.isLoggedIn ||
      account.accountType !== "USER" ||
      account.user.role !== "ADMIN"
    ) {
      return { success: false, message: "Unauthorized" };
    }

    if (!playerId) {
      return { success: false, message: "Player ID required" };
    }

    const player = await prisma.player.findUnique({ where: { id: playerId } });
    if (!player || !player.isActive) {
      return { success: false, message: "Player not found" };
    }

    if (!player.paymentScreenshot) {
      return {
        success: false,
        message: "No payment screenshot to approve",
      };
    }

    await prisma.player.update({
      where: { id: playerId },
      data: {
        payment: true,
        paymentStatus: "APPROVED",
        paymentRejectionReason: null,
      },
    });

    return { success: true, message: "Payment approved" };
  } catch (error) {
    console.error("approvePlayerPayment error:", error);
    return { success: false, message: "Failed to approve payment" };
  }
}

export async function rejectPlayerPayment({
  playerId,
  reason,
}: {
  playerId: string;
  reason?: string;
}) {
  try {
    const account = await getCurrentAccount();

    if (
      !account.isLoggedIn ||
      account.accountType !== "USER" ||
      account.user.role !== "ADMIN"
    ) {
      return { success: false, message: "Unauthorized" };
    }

    if (!playerId) {
      return { success: false, message: "Player ID required" };
    }

    const player = await prisma.player.findUnique({ where: { id: playerId } });
    if (!player || !player.isActive) {
      return { success: false, message: "Player not found" };
    }

    await prisma.player.update({
      where: { id: playerId },
      data: {
        payment: false,
        paymentStatus: "REJECTED",
        paymentRejectionReason: reason?.trim() || null,
      },
    });

    return { success: true, message: "Payment rejected" };
  } catch (error) {
    console.error("rejectPlayerPayment error:", error);
    return { success: false, message: "Failed to reject payment" };
  }
}

//______PUBLIC PLAYER LIST (view only)____________

export type PublicPlayer = {
  id: string;
  name: string;
  fatherName: string;
  age: number;
  role: string;
  battingStyle: string | null;
  bowlingStyle: string | null;
  panchayat: string;
  photoUrl: string | null;
  price: number | null;
  teamName: string | null;
  teamImage: string | null;
};

export async function getPublicPlayers() {
  try {
    const season = await prisma.season.findFirst({
      where: { isActive: true },
      orderBy: { seasonNumber: "desc" },
      select: {
        id: true,
        seasonName: true,
        seasonNumber: true,
        year: true,
      },
    });

    if (!season) {
      return {
        success: false as const,
        message: "No active season found",
        players: [] as PublicPlayer[],
        season: null,
      };
    }

    const players = await prisma.player.findMany({
      where: {
        seasonId: season.id,
        isActive: true,
        payment: true,
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        fatherName: true,
        age: true,
        role: true,
        battingStyle: true,
        bowlingStyle: true,
        panchayat: true,
        photoUrl: true,
        price: true,
        team: {
          select: {
            teamName: true,
            teamImage: true,
          },
        },
      },
    });

    const publicPlayers: PublicPlayer[] = players.map((player) => ({
      id: player.id,
      name: player.name,
      fatherName: player.fatherName,
      age: player.age,
      role: player.role,
      battingStyle: player.battingStyle,
      bowlingStyle: player.bowlingStyle,
      panchayat: player.panchayat,
      photoUrl: player.photoUrl,
      price: player.price,
      teamName: player.team?.teamName ?? null,
      teamImage: player.team?.teamImage ?? null,
    }));

    return {
      success: true as const,
      players: publicPlayers,
      season,
    };
  } catch (error) {
    console.error("getPublicPlayers error:", error);
    return {
      success: false as const,
      message: "Failed to load players",
      players: [] as PublicPlayer[],
      season: null,
    };
  }
}

export async function deletePlayer(playerId: string) {
  try {
    const account = await getCurrentAccount();

    if (
      !account.isLoggedIn ||
      account.accountType !== "USER" ||
      account.user.role !== "ADMIN"
    ) {
      return { success: false, message: "Unauthorized" };
    }

    if (!playerId) {
      return { success: false, message: "Player ID required" };
    }

    const player = await prisma.player.findUnique({ where: { id: playerId } });
    if (!player || !player.isActive) {
      return { success: false, message: "Player not found" };
    }

    await prisma.player.update({
      where: { id: playerId },
      data: { isActive: false },
    });

    return { success: true, message: "Player deleted successfully" };
  } catch (error) {
    console.error("deletePlayer error:", error);
    return { success: false, message: "Failed to delete player" };
  }
}
