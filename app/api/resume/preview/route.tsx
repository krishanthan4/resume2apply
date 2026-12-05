import { NextResponse } from "next/server";
import { renderToStream } from "@react-pdf/renderer";
import ResumeDocument from "@/app/components/resume-template/sections/MainResumePage";
import { withoutTrailingSpace } from "@/app/components/resume-template/getEditorLines";

export async function POST(request: Request) {
  try {
    const configData = await request.json();

    // A spacer after the last line has nothing to push and only adds a blank page.
    const safeConfig = {
      ...configData,
      lineSpaces: withoutTrailingSpace(configData),
    };

    // Render to stream with the incoming config
    const stream = await renderToStream(
      <ResumeDocument config={safeConfig} type={configData.type || "detailed"} isEditor={true} />
    );

    // Convert string to Response
    return new NextResponse(stream as any, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="preview.pdf"`,
      },
    });
  } catch (error) {
    console.error("PDF Generation Error:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF preview" },
      { status: 500 }
    );
  }
}
