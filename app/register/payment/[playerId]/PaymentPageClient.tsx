"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { CheckCircle2, Copy, Download, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { submitPaymentProof } from "@/app/actions/players";

type PlayerPayment = {
  id: string;
  name: string;
  phone: string;
  payment: boolean;
  paymentStatus: "UNPAID" | "PENDING" | "APPROVED" | "REJECTED";
  paymentScreenshot: string | null;
  paymentRejectionReason: string | null;
  season: {
    id: string;
    seasonName: string | null;
    seasonNumber: number;
    year: string;
    registrationFee: number;
    isActive: boolean;
  };
};

type PaymentAdmin = {
  qrImageUrl: string;
  upiId: string;
  name: string;
  phone: string;
};

export default function PaymentPageClient({
  player,
  paymentAdmin,
  registrationFee,
}: {
  player: PlayerPayment;
  paymentAdmin: PaymentAdmin;
  registrationFee: number;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(
    player.paymentStatus === "PENDING" || player.paymentStatus === "APPROVED"
  );
  const [status, setStatus] = useState(player.paymentStatus);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    toast.dismiss();
  }, []);

  const canUpload = status === "UNPAID" || status === "REJECTED";

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(paymentAdmin.upiId);
      toast.success("UPI ID copied");
    } catch {
      toast.error("Failed to copy UPI ID");
    }
  };

  const handleDownloadQr = async () => {
    try {
      const res = await fetch(paymentAdmin.qrImageUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hpl-payment-qr-${player.name.replace(/\s+/g, "-")}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("QR downloaded");
    } catch {
      // Fallback: open image so user can save manually
      window.open(paymentAdmin.qrImageUrl, "_blank");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Screenshot must be smaller than 5MB");
      e.target.value = "";
      setPreview(null);
      return;
    }

    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      toast.error("Please upload a payment screenshot");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("playerId", player.id);
      formData.append("screenshot", file);

      const res = await submitPaymentProof(formData);
      if (!res.success) {
        toast.error(res.message);
        return;
      }

      toast.success(res.message);
      setSubmitted(true);
      setStatus("PENDING");
    } catch {
      toast.error("Failed to submit payment proof");
    } finally {
      setLoading(false);
    }
  };

  if (submitted || status === "PENDING" || status === "APPROVED") {
    return (
      <div className="min-h-screen mt-10 bg-linear-to-br from-zinc-100 to-zinc-200 flex items-center justify-center md:px-4 md:py-10">
        <Card className="w-full max-w-lg shadow-xl md:rounded-2xl bg-white">
          <CardContent className="py-12 px-6 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" />
            <h2 className="text-2xl font-bold text-[#071A2E]">
              {status === "APPROVED"
                ? "Payment Approved"
                : "Payment Proof Submitted"}
            </h2>
            <p className="text-muted-foreground">
              {status === "APPROVED"
                ? "Your registration payment has been verified. You are eligible for the auction."
                : "Thank you! Your payment screenshot is under admin review. You will be eligible for auction after approval."}
            </p>
            {status !== "APPROVED" && (
              <p className="rounded-lg border border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-950 text-left leading-relaxed">
                नोट: आपका भुगतान स्क्रीनशॉट एडमिन के पास अनुमोदन (Approval) के
                लिए भेजा गया है। जाँच के बाद ही आपका रजिस्ट्रेशन स्वीकृत होगा।
                यदि गलत, अस्पष्ट या अमान्य भुगतान स्क्रीनशॉट अपलोड किया गया है,
                तो आपका भुगतान अस्वीकार (Reject) कर दिया जाएगा।
              </p>
            )}
            <p className="text-sm font-medium text-[#071A2E]">
              Player: {player.name}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen mt-10 bg-linear-to-br from-zinc-100 to-zinc-200 flex items-center justify-center md:px-4 md:py-10">
      <Card className="w-full max-w-2xl shadow-xl md:rounded-2xl bg-red-50">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="text-3xl font-bold">
            Registration Payment
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Pay the registration fee and upload your payment screenshot
          </p>
          <p className="font-semibold">
            {player.name} • Season {player.season.seasonNumber}{" "}
            {player.season.year}
          </p>
        </CardHeader>

        <CardContent className="space-y-8">
          {status === "REJECTED" && (
            <div className="rounded-xl border border-red-300 bg-red-100 px-4 py-3 text-sm text-red-800">
              <p className="font-semibold">Payment rejected</p>
              <p>
                {player.paymentRejectionReason ||
                  "Please re-upload a clear payment screenshot."}
              </p>
            </div>
          )}

          {canUpload && (
            <div className="rounded-xl border-2 border-red-500 bg-red-100 px-4 py-3 text-sm font-semibold text-red-700 shadow-sm">
              महत्वपूर्ण: भुगतान स्क्रीनशॉट अपलोड किए बिना आपका रजिस्ट्रेशन
              अस्वीकार (Reject) कर दिया जाएगा। कृपया भुगतान के बाद स्क्रीनशॉट
              अवश्य अपलोड करें।
            </div>
          )}

          <div className="rounded-xl bg-white border p-5 space-y-2 text-center">
            <p className="text-sm text-muted-foreground">Registration Fee</p>
            <p className="text-4xl font-extrabold text-[#071A2E]">
              ₹{registrationFee}
            </p>
            <p className="text-sm text-muted-foreground">
              Pay to {paymentAdmin.name}
            </p>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="relative h-56 w-56 rounded-xl overflow-hidden border bg-white">
              <Image
                src={paymentAdmin.qrImageUrl}
                alt="Payment QR Code"
                fill
                className="object-contain p-2"
                unoptimized
              />
            </div>

            <div className="flex flex-wrap gap-3 justify-center">
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadQr}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Download QR
              </Button>
            </div>
          </div>

          <div className="rounded-xl bg-white border p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wide">
                UPI ID
              </p>
              <p className="font-semibold text-lg break-all">
                {paymentAdmin.upiId}
              </p>
            </div>
            <Button
              type="button"
              onClick={handleCopyUpi}
              className="gap-2 bg-[#071A2E] hover:bg-[#0b2c4d]"
            >
              <Copy className="h-4 w-4" />
              Copy UPI ID
            </Button>
          </div>

          {canUpload && (
            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border-2 border-dashed border-amber-500 bg-amber-50 p-4 ring-4 ring-amber-300/50">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white shadow animate-bounce">
                    <Upload className="h-4 w-4" />
                  </span>
                  <Label className="text-base font-bold text-amber-950">
                    Upload Payment Screenshot *
                  </Label>
                </div>
                <p className="rounded-lg border border-amber-400 bg-white/80 px-3 py-2 text-sm text-amber-950">
                  नोट: आप भुगतान (Payment) का सही स्क्रीनशॉट अपलोड करें, क्योंकि
                  इसे जाँच (Verification) के लिए एडमिन के पास भेजा जाएगा। गलत या
                  अमान्य स्क्रीनशॉट अपलोड करने पर आपका भुगतान अस्वीकार (Reject) कर
                  दिया जाएगा।
                </p>
                <Input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="h-12 cursor-pointer border-2 border-amber-500 bg-white file:mr-4 file:rounded-md file:border-0 file:bg-amber-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-amber-600"
                />
                <p className="text-center text-xs font-semibold text-amber-800">
                  ⬆ Click Choose File to upload your payment screenshot
                </p>
              </div>

              {preview && (
                <div className="relative h-64 w-full rounded-xl overflow-hidden border bg-white">
                  <Image
                    src={preview}
                    alt="Payment screenshot preview"
                    fill
                    className="object-contain"
                    unoptimized
                  />
                </div>
              )}

              <Button
                type="button"
                disabled={loading}
                onClick={handleSubmit}
                className="w-full h-12 text-base gap-2"
              >
                <Upload className="h-4 w-4" />
                {loading ? "Submitting..." : "Submit Payment Proof"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
