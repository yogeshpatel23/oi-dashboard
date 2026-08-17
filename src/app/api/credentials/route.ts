import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import BrokerCredential from "@/models/BrokerCredential";
import { encrypt, decrypt } from "@/lib/encryption";

const credentialsSchema = z.object({
  broker: z.string().min(1).default("fyers"),
  clientId: z.string().min(1, "Client ID is required"),
  apiKey: z.string().min(1, "API key is required"),
  apiSecret: z.string().min(1, "API secret is required"),
  redirectUri: z.string().min(1, "Redirect Url is required"),
});

function mask(value: string) {
  if (value.length <= 4) return "****";
  return `${"*".repeat(value.length - 4)}${value.slice(-4)}`;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  const cred = await BrokerCredential.findOne({ userId: session.user.id });

  if (!cred) return NextResponse.json({ credential: null });

  return NextResponse.json({
    credential: {
      broker: cred.broker,
      clientId: cred.clientId,
      apiKeyMasked: mask(cred.clientId), // never decrypt/return real key material
      apiKey: decrypt(cred.apiKeyEnc),
      hasToken: Boolean(cred.tokenEnc),
      redirectUri: cred.redirectUri,
      tokenGeneratedAt: cred.tokenGeneratedAt,
      tokenExpiresAt: cred.tokenExpiresAt,
      updatedAt: cred.updatedAt,
    },
  });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const parsed = credentialsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  const { broker, clientId, apiKey, apiSecret, redirectUri } = parsed.data;
  await dbConnect();

  await BrokerCredential.findOneAndUpdate(
    { userId: session.user.id, broker },
    {
      $set: {
        userId: session.user.id,
        broker,
        clientId,
        apiKeyEnc: encrypt(apiKey),
        apiSecretEnc: encrypt(apiSecret),
        redirectUri,
      },
      // clear any stale token — it was generated from the old keys
      $unset: { tokenEnc: "", tokenGeneratedAt: "", tokenExpiresAt: "" },
    },
    { upsert: true, new: true },
  );

  return NextResponse.json({ success: true });
}

export async function DELETE() {
  const session = await getServerSession(authOptions);
  if (!session?.user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  await BrokerCredential.deleteOne({ userId: session.user.id });
  return NextResponse.json({ success: true });
}
