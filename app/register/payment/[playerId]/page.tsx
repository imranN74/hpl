import { getPaymentPageData } from "@/app/actions/players";
import PaymentPageClient from "./PaymentPageClient";

export default async function PaymentPage({
  params,
}: {
  params: Promise<{ playerId: string }>;
}) {
  const { playerId } = await params;
  const data = await getPaymentPageData(playerId);

  if (!data.success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-100 px-4">
        <p className="text-red-600 text-center">{data.message}</p>
      </div>
    );
  }

  return (
    <PaymentPageClient
      player={data.player}
      paymentAdmin={data.paymentAdmin}
      registrationFee={data.registrationFee}
    />
  );
}
