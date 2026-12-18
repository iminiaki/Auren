"use client";

import { Toaster as SileoToaster } from "sileo";

/**
 * App-wide toast host (Sileo). Fire toasts with `sileo.success / error / warning / info / promise`.
 * Colors come from the theme tokens in globals.css, so toasts follow light/dark automatically.
 * Top-center, just under the header: clear of the mobile app deck and the thumb zone.
 */
export function Toaster() {
  return <SileoToaster position="top-center" offset={{ top: "calc(3.5rem + env(safe-area-inset-top, 0px))" }} />;
}
