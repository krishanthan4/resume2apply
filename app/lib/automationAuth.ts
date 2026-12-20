import crypto from "node:crypto";
import dbConnect from "@/app/utils/mongodb";
import User from "@/app/models/User";

export type AutomationIdentity = { userId: string };

export async function requireAutomation(request: Request): Promise<{ ok: true; identity: AutomationIdentity } | { ok: false; status: number; statusName: string }> {
  const key = process.env.AUTOMATION_API_KEY || "";
  if (key.length < 32) return { ok: false, status: 503, statusName: "automation_disabled" };

  const authorization = request.headers.get("authorization") || "";
  const presented = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const presentedHash = crypto.createHash("sha256").update(presented).digest();
  const keyHash = crypto.createHash("sha256").update(key).digest();
  if (!crypto.timingSafeEqual(presentedHash, keyHash)) return { ok: false, status: 401, statusName: "unauthorized" };

  const userId = process.env.AUTOMATION_USER_ID;
  if (!userId) return { ok: false, status: 503, statusName: "automation_disabled" };
  await dbConnect();
  const user = await User.findById(userId).lean();
  if (!user) return { ok: false, status: 503, statusName: "automation_disabled" };
  return { ok: true, identity: { userId: String(user._id) } };
}
