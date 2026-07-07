export function ReportSkeleton() {
  return (
    <div className="report-page" aria-busy="true" aria-label="加载报告中">
      <div className="report-masthead">
        <div className="report-skeleton-line w-60 h-lg" aria-hidden="true" />
        <div className="report-skeleton-line w-80" aria-hidden="true" />
      </div>
      <div className="report-skeleton">
        <div className="report-skeleton-line" aria-hidden="true" />
        <div className="report-skeleton-line" aria-hidden="true" />
        <div className="report-skeleton-line w-80" aria-hidden="true" />
        <div className="report-skeleton-line w-60" aria-hidden="true" />
      </div>
    </div>
  )
}
