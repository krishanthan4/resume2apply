import { NextResponse } from "next/server";
import dbConnect from "@/app/utils/mongodb";
import { getSession } from "@/app/lib/auth";
import { renderResumePdfForUser } from "@/app/utils/renderResumePdf";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session?.userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "detailed";
    const execSummaryId = searchParams.get("execSummaryId") || undefined;
    const pdf = await renderResumePdfForUser(session.userId, { type, execSummaryId });

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="resume-${type}.pdf"`,
      },
    });
  } catch (error: unknown) {
    return NextResponse.json({ error: "Failed to generate PDF", detail: error instanceof Error ? error.message : undefined }, { status: 500 });
  }
}
