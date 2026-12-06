import { NextResponse } from "next/server";
import { getGithubContributions } from "@/lib/github";
import { readCollection } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const site = await readCollection("site");
  const username = searchParams.get("username") || site.githubUsername || "AiT0T";
  const data = await getGithubContributions(username);
  return NextResponse.json({ success: true, ...data });
}
