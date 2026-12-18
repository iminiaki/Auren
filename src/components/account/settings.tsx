"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { sileo } from "sileo";

import { SectionHeader } from "@/components/account/shared";
import { useAuth } from "@/components/auth-context";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useRates } from "@/hooks/use-rates";
import type { MemberSettings, NotificationKey } from "@/lib/exchange/preferences";

const NOTIFICATIONS: { key: NotificationKey; label: string; hint: string; locked?: boolean }[] = [
  { key: "tradeConfirmations", label: "Trade confirmations", hint: "A message each time an order fills." },
  { key: "walletUpdates", label: "Deposits & withdrawals", hint: "When a request is approved, sent or rejected." },
  { key: "priceAlerts", label: "Watchlist price moves", hint: "Big daily moves on coins you watch." },
  { key: "securityAlerts", label: "Security alerts", hint: "New sign-ins and password changes. Always on.", locked: true },
  { key: "newsletter", label: "Product news", hint: "New features and markets, at most monthly." },
];

export function SettingsTab() {
  const { user } = useAuth();
  if (!user) return null;
  return <SettingsForm key={JSON.stringify(user.settings)} saved={user.settings} />;
}

function SettingsForm({ saved }: { saved: MemberSettings }) {
  const { updateProfile } = useAuth();
  const { tomanRate } = useRates();
  const [settings, setSettings] = useState(saved);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(settings) !== JSON.stringify(saved);

  const save = async () => {
    setBusy(true);
    try {
      await updateProfile({ settings });
      sileo.success({ title: "Settings saved" });
    } catch (err) {
      sileo.error({ title: authErrorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <SectionHeader title="Display" />
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-medium">Currency</p>
              <p className="text-sm text-muted-foreground">
                Balances and prices in your account.
                {tomanRate ? ` 1 USD ≈ ${Math.round(tomanRate).toLocaleString("en-US")} Toman.` : ""}
              </p>
            </div>
            <ToggleGroup
              type="single"
              variant="outline"
              value={settings.displayCurrency}
              onValueChange={(v) => v && setSettings((s) => ({ ...s, displayCurrency: v as MemberSettings["displayCurrency"] }))}
            >
              <ToggleGroupItem value="usd" className="px-4">
                USD
              </ToggleGroupItem>
              <ToggleGroupItem value="toman" className="px-4" disabled={!tomanRate}>
                Toman
              </ToggleGroupItem>
            </ToggleGroup>
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Notifications" description="Choose what we tell you about." />
        <Card className="py-0">
          <CardContent className="divide-y p-0">
            {NOTIFICATIONS.map((n) => (
              <div key={n.key} className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <Label htmlFor={`set-${n.key}`} className="font-medium">
                    {n.label}
                  </Label>
                  <p className="mt-0.5 text-sm text-muted-foreground">{n.hint}</p>
                </div>
                <Switch
                  id={`set-${n.key}`}
                  checked={n.locked ? true : settings[n.key]}
                  disabled={n.locked}
                  onCheckedChange={(v) => setSettings((s) => ({ ...s, [n.key]: v }))}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <div className="flex gap-2">
        <Button onClick={() => void save()} disabled={!dirty || busy}>
          {busy ? <Loader2 className="animate-spin" /> : null}
          Save settings
        </Button>
        {dirty ? (
          <Button variant="ghost" onClick={() => setSettings(saved)}>
            Discard
          </Button>
        ) : null}
      </div>
    </div>
  );
}
