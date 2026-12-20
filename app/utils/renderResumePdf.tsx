/* eslint-disable @typescript-eslint/no-explicit-any */
import { renderToBuffer } from "@react-pdf/renderer";
import ResumeDocument from "@/app/components/resume-template/sections/MainResumePage";
import { withoutTrailingSpace } from "@/app/components/resume-template/getEditorLines";
import dbConnect from "@/app/utils/mongodb";
import ResumeContent from "@/app/models/ResumeContent";
import ExecutiveSummaryTemplate from "@/app/models/ExecutiveSummaryTemplate";

export async function renderResumePdf(config: any, type = "detailed", isEditor = true): Promise<Buffer> {
  const safeConfig = { ...config, lineSpaces: withoutTrailingSpace(config) };
  return renderToBuffer(<ResumeDocument config={safeConfig} type={type} isEditor={isEditor} />);
}

export async function renderResumePdfForUser(
  userId: string,
  opts: { type?: string; execSummaryId?: string } = {}
): Promise<Buffer> {
  await dbConnect();
  const resumeData = await ResumeContent.findOne({ userId }).lean() || {};
  const type = opts.type || "detailed";
  const isSingle = type.includes("single");

  let generalSummaryData = null;
  if (opts.execSummaryId) {
    generalSummaryData = await ExecutiveSummaryTemplate.findOne({ _id: opts.execSummaryId, userId }).lean();
  } else {
    generalSummaryData = await ExecutiveSummaryTemplate.findOne({
      userId,
      title: { $regex: /general executive summary/i },
    }).lean();
  }

  const defaultConfigOverrides = isSingle ? {
    subTitlesSpaceBottom: 1,
    headerNameMarginBottom: 0,
    sectionTitleBoxMarginTop: 5,
    sectionTitleBoxMarginBottom: 3,
    sectionTitleBoxPaddingTop: 5,
    pagePaddingTop: 0.2,
    pagePaddingBottom: 0.1,
    pagePaddingLeft: 0.3,
    pagePaddingRight: 0.3,
    maxProjects: 2,
    maxExperienceBullets: 4,
    maxProjectBullets: 3,
    noHyperlinks: type === "downloadable_single",
  } : {
    subTitlesSpaceBottom: 2,
    headerNameMarginBottom: 3,
    sectionTitleBoxMarginTop: 8,
    sectionTitleBoxMarginBottom: 5,
    sectionTitleBoxPaddingTop: 8,
    pagePaddingTop: 0.3,
    pagePaddingBottom: 0.3,
    pagePaddingLeft: 0.4,
    pagePaddingRight: 0.4,
    maxProjects: 4,
    maxExperienceBullets: 7,
    maxProjectBullets: 4,
    noHyperlinks: type === "downloadable_detailed",
  };

  const fullConfigData = {
    ...resumeData,
    ...defaultConfigOverrides,
    dividerPosition: "top",
    generalExecutiveSummary: generalSummaryData,
  };
  return renderResumePdf(fullConfigData, type, false);
}
