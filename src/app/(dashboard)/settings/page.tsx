"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import Link from "next/link";

interface CredentialSummary {
  broker: string;
  clientId: string;
  redirectUri: string;
  apiKeyMasked: string;
  apiKey: string;
  hasToken: boolean;
  tokenGeneratedAt?: string;
  tokenExpiresAt?: string;
  updatedAt: string;
}

export default function SettingsPage() {
  const [existing, setExisting] = useState<CredentialSummary | null>(null);
  const [broker, setBroker] = useState("flattrade");
  const [clientId, setClientId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [redirectUri, setRedirectUri] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadExisting = useCallback(async () => {
    const res = await fetch("/api/credentials");
    const json = await res.json();
    if (json.credential) {
      setExisting(json.credential);
      setBroker(json.credential.broker);
      setClientId(json.credential.clientId);
      setRedirectUri(json.credential.redirectUri);
    }
  }, []);

  useEffect(() => {
    loadExisting();
  }, [loadExisting]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          broker,
          clientId,
          apiKey,
          apiSecret,
          redirectUri,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to save credentials");
      setMessage({ type: "success", text: "Credentials saved and encrypted." });
      setApiKey("");
      setApiSecret("");
      await loadExisting();
    } catch (err) {
      setMessage({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Remove saved broker credentials?")) return;
    await fetch("/api/credentials", { method: "DELETE" });
    setExisting(null);
    setClientId("");
    setMessage({ type: "success", text: "Credentials removed." });
  }

  const isValid =
    existing?.tokenExpiresAt &&
    new Date(existing.tokenExpiresAt).getTime() > new Date().getTime();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {existing && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4" /> Daily Session Token
            </CardTitle>
            <CardDescription>
              Broker session tokens are valid for one trading day. A fresh token
              is generated automatically the first time it&apos;s needed each
              day — or trigger one manually below.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>
              Status:{" "}
              <span
                className={
                  existing.hasToken
                    ? isValid
                      ? "text-primary"
                      : "text-destructive"
                    : "text-muted-foreground"
                }
              >
                {existing.hasToken
                  ? isValid
                    ? "Active"
                    : "Expired"
                  : "Not generated yet"}
              </span>
            </p>
            {existing.tokenGeneratedAt && (
              <p className="text-muted-foreground">
                Generated:{" "}
                {new Date(existing.tokenGeneratedAt).toLocaleString()}
              </p>
            )}
            {existing.tokenExpiresAt && (
              <p className="text-muted-foreground">
                Expires: {new Date(existing.tokenExpiresAt).toLocaleString()}
              </p>
            )}
          </CardContent>
          <CardFooter>
            {/* https://api-t1.fyers.in/api/v3/generate-authcode?client_id=AD8ZJJTSU6-100&redirect_uri=http%3A%2F%2F127.0.0.1%3A3000%2Fcallback&response_type=code&state=sample_state */}
            <Button asChild variant="secondary">
              <Link
                href={`https://api-t1.fyers.in/api/v3/generate-authcode?client_id=${existing.apiKey}&redirect_uri=${existing.redirectUri}&response_type=code&state=sample_state`}
              >
                Generate token now
              </Link>
            </Button>
          </CardFooter>
        </Card>
      )}

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Broker API Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Your API key and secret are encrypted at rest (AES-256-GCM) and never
          shown again after saving.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4" /> API Credentials
          </CardTitle>
          <CardDescription>
            {existing
              ? `Saved for ${existing.broker} · client ID ending in ${existing.apiKeyMasked.slice(-4)}`
              : "No credentials saved yet."}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSave}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="broker">Broker</Label>
              <Input
                id="broker"
                value={broker}
                onChange={(e) => setBroker(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clientId">Client ID</Label>
              <Input
                id="clientId"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="apiKey">API Key</Label>
              <Input
                id="apiKey"
                type="password"
                placeholder={existing ? "Leave filled to rotate the key" : ""}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="apiSecret">API Secret</Label>
              <Input
                id="apiSecret"
                type="password"
                value={apiSecret}
                onChange={(e) => setApiSecret(e.target.value)}
                required
              />
            </div>
            {message && (
              <p
                className={`text-sm ${message.type === "error" ? "text-destructive" : "text-primary"}`}
              >
                {message.text}
              </p>
            )}
            <div className="space-y-2">
              <Label htmlFor="redirectUri">Redirect Url</Label>
              <Input
                id="redirectUri"
                type="text"
                value={redirectUri}
                onChange={(e) => setRedirectUri(e.target.value)}
                required
              />
            </div>
            {message && (
              <p
                className={`text-sm ${message.type === "error" ? "text-destructive" : "text-primary"}`}
              >
                {message.text}
              </p>
            )}
          </CardContent>
          <CardFooter className="justify-between">
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : existing
                  ? "Update credentials"
                  : "Save credentials"}
            </Button>
            {existing && (
              <Button type="button" variant="ghost" onClick={handleDelete}>
                <Trash2 className="mr-1.5 h-4 w-4" /> Remove
              </Button>
            )}
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
