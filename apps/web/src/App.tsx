import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { AppLayout } from './layouts/AppLayout'
import { ResearchLayout } from './layouts/ResearchLayout'
import { BacktestsPage } from './pages/BacktestsPage'
import { ComparePage } from './pages/ComparePage'
import { HistoryPage } from './pages/HistoryPage'
import { DashboardPage } from './pages/DashboardPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { QueuePage } from './pages/QueuePage'
import { RegisterPage } from './pages/RegisterPage'
import { ReportPage } from './pages/ReportPage'
import { RunPage } from './pages/RunPage'
import { SharePage } from './pages/SharePage'
import { WatchlistPage } from './pages/WatchlistPage'
import { ResearchAgentPage } from './pages/research/ResearchAgentPage'
import { ResearchAlphaPage } from './pages/research/ResearchAlphaPage'
import { ResearchComparePage } from './pages/research/ResearchComparePage'
import { ResearchCorrelationPage } from './pages/research/ResearchCorrelationPage'
import { ResearchRunDetailPage } from './pages/research/ResearchRunDetailPage'
import { ResearchRunsPage } from './pages/research/ResearchRunsPage'
import { ResearchScheduledPage } from './pages/research/ResearchScheduledPage'
import { ResearchShadowPage } from './pages/research/ResearchShadowPage'
import { ResearchSwarmPage } from './pages/research/ResearchSwarmPage'
import { ResearchSettingsPage } from './pages/settings/ResearchSettingsPage'

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/s/:token" element={<SharePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="analyze" element={<HomePage />} />
            <Route path="run/:jobId" element={<RunPage />} />
            <Route path="report/:jobId" element={<ReportPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="history/compare" element={<ComparePage />} />
            <Route path="watchlist" element={<WatchlistPage />} />
            <Route path="queue" element={<QueuePage />} />
            <Route path="backtests" element={<BacktestsPage />} />
            <Route path="backtests/:backtestId" element={<BacktestsPage />} />
            <Route
              path="settings/research"
              element={
                <ProtectedRoute>
                  <ResearchSettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="research"
              element={
                <ProtectedRoute>
                  <ResearchLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="agent" replace />} />
              <Route path="agent" element={<ResearchAgentPage />} />
              <Route path="swarm" element={<ResearchSwarmPage />} />
              <Route path="alpha" element={<ResearchAlphaPage />} />
              <Route path="alpha/bench" element={<ResearchAlphaPage />} />
              <Route path="alpha/compare" element={<ResearchAlphaPage />} />
              <Route path="alpha/:alphaId" element={<ResearchAlphaPage />} />
              <Route path="runs" element={<ResearchRunsPage />} />
              <Route path="runs/:runId" element={<ResearchRunDetailPage />} />
              <Route path="compare" element={<ResearchComparePage />} />
              <Route path="correlation" element={<ResearchCorrelationPage />} />
              <Route path="shadow" element={<ResearchShadowPage />} />
              <Route path="scheduled" element={<ResearchScheduledPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
        <Toaster />
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
