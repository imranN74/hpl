import { redirect } from "next/navigation";
import PlayerRegistrationPage from "./RegistrationForm";
import { getCurrentSeasonDetails } from "@/app/actions/season";
import { isRegistrationClosed } from "@/lib/registration";

export default async function Registration() {
  const season = await getCurrentSeasonDetails();

  if (!season) {
    return <p className="text-sm text-red-500">No active season available</p>;
  }

  if (isRegistrationClosed(season.auctionDate)) {
    redirect("/register-soon");
  }

  return <PlayerRegistrationPage seasonData={season} />;
}
