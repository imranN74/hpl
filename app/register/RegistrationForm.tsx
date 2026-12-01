"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { playerRegistration } from "../actions/players";

export default function PlayerRegistrationPage(seasonData: any) {
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // console.log(seasonData);

  // State for Select components
  const [role, setRole] = useState("");
  const [battingStyle, setBattingStyle] = useState("");
  const [bowlingStyle, setBowlingStyle] = useState("");

  const MAX_PHOTO_SIZE_MB = 5;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_PHOTO_SIZE_MB * 1024 * 1024) {
      toast.error(
        "Image is too large. Please upload a photo smaller than 5MB."
      );
      e.target.value = "";
      setPreview(null);
      return;
    }

    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;

    try {
      if (!acceptedTerms) {
        toast.error("Please accept Terms & Conditions.");
        return;
      }

      const imageFile = fileRef.current?.files?.[0];
      if (!imageFile) {
        toast.error("Please upload a player photo");
        return;
      }
      if (imageFile.size > MAX_PHOTO_SIZE_MB * 1024 * 1024) {
        toast.error(
          "Image is too large. Please upload a photo smaller than 5MB."
        );
        return;
      }

      setLoading(true);
      const toastId = toast.loading("Preparing your registration...");

      const formData = new FormData(form);
      formData.append("seasonId", seasonData?.seasonData?.id);
      formData.set("photo", imageFile);

      const response = await playerRegistration(formData);

      if (response?.success && response.playerId) {
        toast.loading("Taking you to payment page...", { id: toastId });
        router.push(`/register/payment/${response.playerId}`);
        return;
      }

      toast.error(response.message || "Registration failed", { id: toastId });
    } catch (error: any) {
      console.log(error);
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen mt-10 bg-linear-to-br from-zinc-100 to-zink-200 flex items-center justify-center md:px-4 md:py-10">
      <Card className="w-full max-w-3xl shadow-xl md:rounded-2xl bg-red-50">
        <CardHeader className="text-center space-y-1">
          <CardTitle className="text-3xl font-bold">
            HPL Player Registration Form
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Register yourself for Hurlung Premier League
          </p>
          <p className="font-bold">
            HPL Season&nbsp;
            {seasonData.seasonData.seasonNumber}&nbsp;
            {seasonData.seasonData.year}
          </p>
        </CardHeader>

        <CardContent>
          {/* Avatar Upload */}
          <div className="flex flex-col items-center mb-8 gap-3">
            <div
              onClick={() => fileRef.current?.click()}
              className={`relative h-36 w-36 rounded-full overflow-hidden cursor-pointer transition hover:opacity-90 ${
                preview
                  ? "border-4 border-muted"
                  : "border-2 border-dashed border-muted-foreground/50 bg-muted/30"
              }`}
            >
              {preview ? (
                <Image
                  src={preview}
                  alt="Player Photo"
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Plus className="h-10 w-10 text-muted-foreground/70" strokeWidth={1.5} />
                </div>
              )}
            </div>

            <p className="text-sm text-muted-foreground">
              Click to upload player photo
            </p>

            <p className="max-w-md rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-center text-sm text-amber-900">
              नोट: कृपया अपनी वर्तमान फोटो अपलोड करें, जिसमें आपका चेहरा साफ़ और
              स्पष्ट दिखाई दे। आपकी फोटो सत्यापन (Verification) के लिए भेजी
              जाएगी। गलत, धुंधली या अस्पष्ट फोटो अपलोड करने पर आपका रजिस्ट्रेशन
              अस्वीकार (Reject) किया जा सकता है।
            </p>

            <Input
              ref={fileRef}
              type="file"
              name="photo"
              accept="image/*"
              required
              onChange={handleImageChange}
              className="hidden"
            />
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Full Width Fields */}
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input
                name="name"
                placeholder="Enter full name"
                required
                className="h-12 text-base"
              />
            </div>
            <div className="space-y-2">
              <Label>Father's Name</Label>
              <Input
                name="fatherName"
                placeholder="Enter father name"
                required
                className="h-12 text-base"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  name="phone"
                  placeholder="10-digit mobile number"
                  required
                  type="text"
                  maxLength={10}
                  className="h-12 text-base"
                />
              </div>

              <div className="space-y-2">
                <Label>Age</Label>
                <Input
                  name="age"
                  type="text"
                  maxLength={2}
                  required
                  className="h-12 text-base"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-4">
              {/* Player Role */}
              <div className="space-y-1.5 w-full">
                <Label>Player Role</Label>
                <input type="hidden" name="role" value={role} required />
                <Select value={role} onValueChange={setRole} required>
                  <SelectTrigger className="h-12 text-base w-full">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Batsman">Batsman</SelectItem>
                    <SelectItem value="Bowler">Bowler</SelectItem>
                    <SelectItem value="All Rounder">All-Rounder</SelectItem>
                    <SelectItem value="Wicket Keeper Batsman">
                      Wicket Keeper Batsman
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Batting Style */}
              <div className="space-y-1.5 w-full">
                <Label>Batting Style</Label>
                <input type="hidden" name="battingStyle" value={battingStyle} />
                <Select value={battingStyle} onValueChange={setBattingStyle}>
                  <SelectTrigger className="h-12 text-base w-full">
                    <SelectValue placeholder="Batting style" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Right Hand">Right Hand</SelectItem>
                    <SelectItem value="Left Hand">Left Hand</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Bowling Style */}
              <div className="space-y-1.5 w-full">
                <Label>Bowling Style</Label>
                <input type="hidden" name="bowlingStyle" value={bowlingStyle} />
                <Select value={bowlingStyle} onValueChange={setBowlingStyle}>
                  <SelectTrigger className="h-12 text-base w-full">
                    <SelectValue placeholder="Bowling style" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Right Arm Fast">
                      Right Arm Fast
                    </SelectItem>
                    <SelectItem value="Left Arm Fast">Left Arm Fast</SelectItem>
                    <SelectItem value="Off Spin">Off Spin</SelectItem>
                    <SelectItem value="Leg Spin">Leg Spin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Panchayat</Label>
              <Input
                name="panchayat"
                placeholder="Hurlung / Govindpur etc."
                required
                className="h-12 text-base"
              />
            </div>
            <div className="space-y-2">
              <input
                type="hidden"
                name="seasonId"
                value={seasonData.seasonData.id}
              />
            </div>

            <div className="space-y-2">
              <Label>Address</Label>
              <Textarea
                name="address"
                placeholder="Village / Panchayat"
                rows={4}
                required
                className="text-base"
              />
            </div>

            <div className="rounded-xl border border-zinc-300 bg-white/70 px-4 py-4 space-y-3">
              <p className="font-bold text-base">Declaration :-</p>
              <ol className="list-decimal pl-5 space-y-1.5 text-sm leading-relaxed text-zinc-800">
                <li>I am willing to participate in Hurlung Premier League.</li>
                <li>
                  I agree to obey the rules and regulations of the tournament
                  and play with true sportsmen spirit.
                </li>
                <li>
                  I am also aware that if I violate the conditions. I am liable
                  to deregistration.
                </li>
                <li>The given information is true and legal.</li>
                <li>
                  Neither the committee nor the sponsors will be responsible in
                  case of any accident.
                </li>
              </ol>
              <p className="text-sm font-semibold text-[#8B2E2E] leading-relaxed">
                ➤ If any Owner does not buy any players in the auction the
                committee will not be Responsible for that.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg p-4">
              <Checkbox
                id="terms"
                checked={acceptedTerms}
                onCheckedChange={(value) => setAcceptedTerms(Boolean(value))}
              />
              <Label
                htmlFor="terms"
                className="text-sm leading-relaxed cursor-pointer"
              >
                I agree to the
                <a
                  href="/terms"
                  target="_blank"
                  className="underline font-medium hover:text-primary"
                >
                  Terms & Conditions
                </a>{" "}
              </Label>
            </div>

            <Button
              disabled={loading}
              className="w-full h-14 text-lg rounded-xl cursor-pointer"
            >
              {loading ? "Please wait..." : "Continue to Payment →"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
