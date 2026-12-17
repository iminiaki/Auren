import { NextResponse } from "next/server"

import { guardOrigin } from "@/app/api/auth/_shared"
import { endSession } from "@/lib/customer-auth"

export const dynamic = "force-dynamic"

export async function POST() {
  const blocked = await guardOrigin()
  if (blocked) return blocked
  await endSession()
  return NextResponse.json({ ok: true })
}
