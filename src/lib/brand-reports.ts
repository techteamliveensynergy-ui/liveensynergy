/**
 * Puts each published report (brand_analysis_reports, 0115) under the survey it
 * came from (brand_analysis_report_surveys, 0150). A report with no survey (made
 * by hand from an upload), or whose survey isn't on the page, stays in `other`,
 * as does everything while 0150 isn't applied.
 */
export interface BrandReport {
  id: string;
  campaign_id: string;
  title: string;
  row_count: number;
  shared_at: string;
}

export interface ReportSurveyLink {
  report_id: string;
  survey_template_id: string;
}

export function reportsBySurvey(reports: BrandReport[], links: ReportSurveyLink[], surveyIds: string[]) {
  const shown = new Set(surveyIds);
  const surveyOf = new Map(links.map((l) => [l.report_id, l.survey_template_id]));
  const bySurvey = new Map<string, BrandReport[]>();
  const other: BrandReport[] = [];
  for (const r of reports) {
    const survey = surveyOf.get(r.id);
    if (survey && shown.has(survey)) bySurvey.set(survey, [...(bySurvey.get(survey) ?? []), r]);
    else other.push(r);
  }
  return { bySurvey, other };
}
