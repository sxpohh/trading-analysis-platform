import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { AppLayout } from './layouts/AppLayout'
import { BacktestsPage } from './pages/BacktestsPage'
import { ComparePage } from './pages/ComparePage'
import { HistoryPage } from './pages/HistoryPage'
import { DashboardPage } from './pages/DashboardPage'
import { HomePage } from './pages/HomePage'
import { QueuePage } from './pages/QueuePage'
import { ReportPage } from './pages/ReportPage'
import { RunPage } from './pages/RunPage'
import { SharePage } from './pages/SharePage'
import { WatchlistPage } from './pages/WatchlistPage'
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/s/:token" element={<SharePage />} />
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
        </Route>
      </Routes>
      <Toaster />
    </BrowserRouter>
  )
}

export default App
