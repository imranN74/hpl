import { cookies } from "next/headers";
import { verifyJwt } from "@/lib/jwt";

export type CurrentAccount =
  | {
      isLoggedIn: true;
      accountType: "USER";
      user: {
        id: string;
        role: string;
        email: string;
      };
    }
  | {
      isLoggedIn: true;
      accountType: "OWNER";
      owner: {
        ownerName?: string;
        id: string;
        email: string;
        teamId: string;
      };
    }
  | {
      isLoggedIn: false;
    };

function accountFromToken(token: string): CurrentAccount {
  try {
    const payload = verifyJwt(token);

    if (payload.accountType === "USER") {
      return {
        isLoggedIn: true,
        accountType: "USER",
        user: {
          id: payload.id,
          role: payload.role!,
          email: payload.email,
        },
      };
    }

    return {
      isLoggedIn: true,
      accountType: "OWNER",
      owner: {
        ownerName: payload.ownerName,
        id: payload.id,
        email: payload.email,
        teamId: payload.teamId!,
      },
    };
  } catch {
    return { isLoggedIn: false };
  }
}

export async function getCurrentAccount(
  req?: Request
): Promise<CurrentAccount> {
  // Prefer Authorization: Bearer <token> (Postman / API clients)
  const authHeader = req?.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken) return accountFromToken(bearerToken);
  }

  // Fall back to auth_token cookie (browser)
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get("auth_token")?.value;

  if (!cookieToken) return { isLoggedIn: false };

  return accountFromToken(cookieToken);
}
