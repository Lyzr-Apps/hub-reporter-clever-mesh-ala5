'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import {
  getSchedule,
  getScheduleLogs,
  pauseSchedule,
  resumeSchedule,
  cronToHuman,
  triggerScheduleNow,
} from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import {
  HiOutlineTicket,
  HiOutlineCheckCircle,
  HiOutlineExclamationTriangle,
  HiOutlineClock,
  HiOutlineCog6Tooth,
  HiOutlineArrowPath,
  HiOutlineChartBar,
  HiOutlineDocumentText,
  HiOutlineCalendarDays,
  HiOutlineArrowTrendingUp,
  HiOutlineArrowTrendingDown,
  HiOutlinePaperAirplane,
  HiOutlineXMark,
  HiOutlinePlayCircle,
  HiOutlinePauseCircle,
} from 'react-icons/hi2'
import { FiSlack, FiChevronLeft, FiChevronRight } from 'react-icons/fi'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const AGENT_ID = '6998422a901471fdd3946c53'
const SCHEDULE_ID = '69984232399dfadeac37c9cb'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface Report {
  id: string
  report_date: string
  total_open_tickets: number
  resolved_today: number
  high_priority_count: number
  avg_resolution_time: string
  tickets_by_priority: { high: number; medium: number; low: number }
  tickets_by_status: { open: number; in_progress: number; resolved: number; closed: number }
  tickets_by_category: { category: string; count: number }[]
  report_summary: string
  slack_delivery_status: string
  slack_channel: string
  generated_at: string
}

// ---------------------------------------------------------------------------
// Sample data
// ---------------------------------------------------------------------------
const SAMPLE_REPORTS: Report[] = [
  {
    id: 'sample-1',
    report_date: '2025-02-20',
    total_open_tickets: 47,
    resolved_today: 12,
    high_priority_count: 8,
    avg_resolution_time: '4h 32m',
    tickets_by_priority: { high: 8, medium: 22, low: 17 },
    tickets_by_status: { open: 23, in_progress: 14, resolved: 12, closed: 8 },
    tickets_by_category: [
      { category: 'Billing', count: 14 },
      { category: 'Technical', count: 18 },
      { category: 'Account Access', count: 9 },
      { category: 'Feature Request', count: 6 },
    ],
    report_summary: '## Daily Support Report - Feb 20, 2025\n\n**Total open tickets:** 47 (up 3 from yesterday)\n\n### Key Highlights\n- **12 tickets resolved** today, a 15% improvement over last week\'s average\n- **8 high priority** tickets remain open, down from 11 yesterday\n- Average resolution time improved to **4h 32m** from 5h 10m\n\n### Priority Breakdown\n- High: 8 tickets (17%)\n- Medium: 22 tickets (47%)\n- Low: 17 tickets (36%)\n\n### Category Distribution\n- Technical issues lead with 18 tickets\n- Billing inquiries: 14 tickets\n- Account Access: 9 tickets\n- Feature Requests: 6 tickets\n\n### Recommendations\n- Focus on the 3 aging high-priority technical tickets\n- Consider batch-processing billing inquiries during morning hours',
    slack_delivery_status: 'sent',
    slack_channel: '#support-metrics',
    generated_at: '2025-02-20T09:00:12Z',
  },
  {
    id: 'sample-2',
    report_date: '2025-02-19',
    total_open_tickets: 44,
    resolved_today: 9,
    high_priority_count: 11,
    avg_resolution_time: '5h 10m',
    tickets_by_priority: { high: 11, medium: 19, low: 14 },
    tickets_by_status: { open: 20, in_progress: 15, resolved: 9, closed: 5 },
    tickets_by_category: [
      { category: 'Billing', count: 12 },
      { category: 'Technical', count: 16 },
      { category: 'Account Access', count: 10 },
      { category: 'Feature Request', count: 6 },
    ],
    report_summary: '## Daily Support Report - Feb 19, 2025\n\n**Total open tickets:** 44\n\n### Key Highlights\n- **9 tickets resolved** today\n- **11 high priority** tickets remain open\n- Average resolution time: **5h 10m**\n\n### Priority Breakdown\n- High: 11 tickets (25%)\n- Medium: 19 tickets (43%)\n- Low: 14 tickets (32%)',
    slack_delivery_status: 'sent',
    slack_channel: '#support-metrics',
    generated_at: '2025-02-19T09:00:08Z',
  },
  {
    id: 'sample-3',
    report_date: '2025-02-18',
    total_open_tickets: 39,
    resolved_today: 14,
    high_priority_count: 6,
    avg_resolution_time: '3h 45m',
    tickets_by_priority: { high: 6, medium: 20, low: 13 },
    tickets_by_status: { open: 18, in_progress: 10, resolved: 14, closed: 7 },
    tickets_by_category: [
      { category: 'Billing', count: 10 },
      { category: 'Technical', count: 14 },
      { category: 'Account Access', count: 8 },
      { category: 'Feature Request', count: 7 },
    ],
    report_summary: '## Daily Support Report - Feb 18, 2025\n\n**Total open tickets:** 39\n\n### Key Highlights\n- **14 tickets resolved** today - excellent throughput\n- **6 high priority** tickets remain open\n- Average resolution time: **3h 45m** - best this week',
    slack_delivery_status: 'sent',
    slack_channel: '#support-metrics',
    generated_at: '2025-02-18T09:00:05Z',
  },
]

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function formatDate(dateStr: string): string {
  if (!dateStr) return 'N/A'
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return dateStr
  }
}

function formatDateTime(dateStr: string): string {
  if (!dateStr) return 'N/A'
  try {
    const d = new Date(dateStr)
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  } catch {
    return dateStr
  }
}

// ---------------------------------------------------------------------------
// Skeleton Loader Component
// ---------------------------------------------------------------------------
function SkeletonCard() {
  return (
    <div className="border border-border rounded-sm bg-card p-3">
      <div className="skeleton-shimmer h-3 w-24 rounded-sm mb-2" />
      <div className="skeleton-shimmer h-6 w-16 rounded-sm mb-1" />
      <div className="skeleton-shimmer h-3 w-20 rounded-sm" />
    </div>
  )
}

function SkeletonReport() {
  return (
    <div className="border border-border rounded-sm bg-card p-4 space-y-3">
      <div className="skeleton-shimmer h-4 w-48 rounded-sm" />
      <div className="skeleton-shimmer h-3 w-full rounded-sm" />
      <div className="skeleton-shimmer h-3 w-5/6 rounded-sm" />
      <div className="skeleton-shimmer h-3 w-4/6 rounded-sm" />
      <div className="skeleton-shimmer h-3 w-full rounded-sm" />
      <div className="skeleton-shimmer h-3 w-3/4 rounded-sm" />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Delivery Status Badge
// ---------------------------------------------------------------------------
function DeliveryBadge({ status }: { status: string }) {
  const s = (status || 'pending').toLowerCase()
  let className = 'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-sm '
  if (s === 'sent' || s === 'delivered' || s === 'success') {
    className += 'bg-green-50 text-green-700 border border-green-200'
  } else if (s === 'failed' || s === 'error') {
    className += 'bg-red-50 text-red-700 border border-red-200'
  } else {
    className += 'bg-yellow-50 text-yellow-700 border border-yellow-200'
  }
  return <span className={className}>{s === 'sent' ? 'Sent' : s === 'failed' ? 'Failed' : s.charAt(0).toUpperCase() + s.slice(1)}</span>
}

// ---------------------------------------------------------------------------
// Horizontal Bar
// ---------------------------------------------------------------------------
function HorizontalBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-24 text-muted-foreground truncate">{label}</span>
      <div className="flex-1 h-4 bg-muted rounded-sm overflow-hidden">
        <div className="h-full rounded-sm transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
      <span className="w-8 text-right font-medium">{value}</span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Settings Modal
// ---------------------------------------------------------------------------
function SettingsModal({
  open,
  onClose,
  slackChannel,
  setSlackChannel,
  schedule,
  scheduleLoading,
  onToggleSchedule,
  onTriggerNow,
  logs,
  logsLoading,
}: {
  open: boolean
  onClose: () => void
  slackChannel: string
  setSlackChannel: (v: string) => void
  schedule: Schedule | null
  scheduleLoading: boolean
  onToggleSchedule: () => void
  onTriggerNow: () => void
  logs: ExecutionLog[]
  logsLoading: boolean
}) {
  const [saved, setSaved] = useState(false)

  if (!open) return null

  const handleSave = () => {
    localStorage.setItem('hubspot_slack_channel', slackChannel)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card border border-border rounded-sm w-full max-w-lg max-h-[85vh] overflow-y-auto m-4">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h2 className="text-sm font-semibold">Settings</h2>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded-sm transition-colors">
            <HiOutlineXMark className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-5">
          {/* Connections */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Connections</h3>
            <div className="flex gap-3">
              <div className="flex items-center gap-2 px-3 py-2 border border-border rounded-sm flex-1">
                <HiOutlineTicket className="w-4 h-4 text-orange-500" />
                <span className="text-sm">HubSpot</span>
                <span className="ml-auto inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 border border-green-200 rounded-sm px-1.5 py-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                  Connected
                </span>
              </div>
              <div className="flex items-center gap-2 px-3 py-2 border border-border rounded-sm flex-1">
                <FiSlack className="w-4 h-4 text-purple-600" />
                <span className="text-sm">Slack</span>
                <span className="ml-auto inline-flex items-center gap-1 text-xs text-green-700 bg-green-50 border border-green-200 rounded-sm px-1.5 py-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                  Connected
                </span>
              </div>
            </div>
          </div>

          {/* Slack Channel */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Slack Channel</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={slackChannel}
                onChange={(e) => setSlackChannel(e.target.value)}
                placeholder="#support-metrics"
                className="flex-1 px-3 py-1.5 text-sm border border-border rounded-sm bg-background focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <button onClick={handleSave} className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded-sm hover:opacity-90 transition-opacity">
                {saved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>

          {/* Schedule Management */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Schedule</h3>
            {scheduleLoading ? (
              <div className="space-y-2">
                <div className="skeleton-shimmer h-10 rounded-sm" />
                <div className="skeleton-shimmer h-10 rounded-sm" />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-3 py-2 border border-border rounded-sm">
                  <div>
                    <p className="text-sm font-medium">
                      {schedule?.cron_expression ? cronToHuman(schedule.cron_expression) : 'Every day at 9:00'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Timezone: {schedule?.timezone ?? 'America/New_York'}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-sm border ${schedule?.is_active ? 'bg-green-50 text-green-700 border-green-200' : 'bg-muted text-muted-foreground border-border'}`}>
                    {schedule?.is_active ? 'Active' : 'Paused'}
                  </span>
                </div>
                {schedule?.next_run_time && (
                  <div className="flex items-center gap-2 px-3 py-2 border border-border rounded-sm text-xs text-muted-foreground">
                    <HiOutlineClock className="w-3.5 h-3.5" />
                    <span>Next run: {formatDateTime(schedule.next_run_time)}</span>
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={onToggleSchedule}
                    disabled={scheduleLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-border rounded-sm hover:bg-muted transition-colors flex-1 justify-center"
                  >
                    {schedule?.is_active ? (
                      <>
                        <HiOutlinePauseCircle className="w-4 h-4" />
                        Pause Schedule
                      </>
                    ) : (
                      <>
                        <HiOutlinePlayCircle className="w-4 h-4" />
                        Resume Schedule
                      </>
                    )}
                  </button>
                  <button
                    onClick={onTriggerNow}
                    disabled={scheduleLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-sm border border-border rounded-sm hover:bg-muted transition-colors flex-1 justify-center"
                  >
                    <HiOutlinePaperAirplane className="w-4 h-4" />
                    Run Now
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Recent Executions */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Recent Executions</h3>
            {logsLoading ? (
              <div className="space-y-1">
                <div className="skeleton-shimmer h-8 rounded-sm" />
                <div className="skeleton-shimmer h-8 rounded-sm" />
                <div className="skeleton-shimmer h-8 rounded-sm" />
              </div>
            ) : Array.isArray(logs) && logs.length > 0 ? (
              <div className="border border-border rounded-sm divide-y divide-border max-h-48 overflow-y-auto">
                {logs.slice(0, 10).map((log) => (
                  <div key={log.id} className="flex items-center justify-between px-3 py-1.5 text-xs">
                    <span className="text-muted-foreground">{formatDateTime(log.executed_at)}</span>
                    <span className={log.success ? 'text-green-700' : 'text-red-600'}>
                      {log.success ? 'Success' : 'Failed'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No recent executions found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Report Detail Modal
// ---------------------------------------------------------------------------
function ReportDetailModal({ report, onClose }: { report: Report | null; onClose: () => void }) {
  if (!report) return null

  const totalByPriority = (report.tickets_by_priority?.high ?? 0) + (report.tickets_by_priority?.medium ?? 0) + (report.tickets_by_priority?.low ?? 0)
  const totalByStatus = (report.tickets_by_status?.open ?? 0) + (report.tickets_by_status?.in_progress ?? 0) + (report.tickets_by_status?.resolved ?? 0) + (report.tickets_by_status?.closed ?? 0)
  const maxCategory = Array.isArray(report.tickets_by_category) ? Math.max(...report.tickets_by_category.map((c) => c?.count ?? 0), 1) : 1

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card border border-border rounded-sm w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border sticky top-0 bg-card z-10">
          <div className="flex items-center gap-2">
            <HiOutlineDocumentText className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold">Report: {formatDate(report.report_date)}</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded-sm transition-colors">
            <HiOutlineXMark className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="border border-border rounded-sm p-2 text-center">
              <p className="text-xs text-muted-foreground">Open</p>
              <p className="text-lg font-semibold">{report.total_open_tickets}</p>
            </div>
            <div className="border border-border rounded-sm p-2 text-center">
              <p className="text-xs text-muted-foreground">Resolved</p>
              <p className="text-lg font-semibold text-green-700">{report.resolved_today}</p>
            </div>
            <div className="border border-border rounded-sm p-2 text-center">
              <p className="text-xs text-muted-foreground">High Priority</p>
              <p className="text-lg font-semibold text-red-600">{report.high_priority_count}</p>
            </div>
            <div className="border border-border rounded-sm p-2 text-center">
              <p className="text-xs text-muted-foreground">Avg Resolution</p>
              <p className="text-lg font-semibold">{report.avg_resolution_time || 'N/A'}</p>
            </div>
          </div>

          {/* Priority + Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="border border-border rounded-sm p-3">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">By Priority</h4>
              <div className="space-y-1.5">
                <HorizontalBar label="High" value={report.tickets_by_priority?.high ?? 0} max={totalByPriority} color="hsl(0 70% 50%)" />
                <HorizontalBar label="Medium" value={report.tickets_by_priority?.medium ?? 0} max={totalByPriority} color="hsl(35 80% 50%)" />
                <HorizontalBar label="Low" value={report.tickets_by_priority?.low ?? 0} max={totalByPriority} color="hsl(220 75% 50%)" />
              </div>
            </div>
            <div className="border border-border rounded-sm p-3">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">By Status</h4>
              <div className="space-y-1.5">
                <HorizontalBar label="Open" value={report.tickets_by_status?.open ?? 0} max={totalByStatus} color="hsl(220 75% 50%)" />
                <HorizontalBar label="In Progress" value={report.tickets_by_status?.in_progress ?? 0} max={totalByStatus} color="hsl(35 80% 50%)" />
                <HorizontalBar label="Resolved" value={report.tickets_by_status?.resolved ?? 0} max={totalByStatus} color="hsl(160 65% 40%)" />
                <HorizontalBar label="Closed" value={report.tickets_by_status?.closed ?? 0} max={totalByStatus} color="hsl(280 55% 55%)" />
              </div>
            </div>
          </div>

          {/* Categories */}
          {Array.isArray(report.tickets_by_category) && report.tickets_by_category.length > 0 && (
            <div className="border border-border rounded-sm p-3">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">By Category</h4>
              <div className="space-y-1.5">
                {report.tickets_by_category.map((cat, idx) => (
                  <HorizontalBar key={cat?.category ?? idx} label={cat?.category ?? 'Unknown'} value={cat?.count ?? 0} max={maxCategory} color={['hsl(220 75% 50%)', 'hsl(160 65% 40%)', 'hsl(280 55% 55%)', 'hsl(35 80% 50%)', 'hsl(0 70% 50%)'][idx % 5]} />
                ))}
              </div>
            </div>
          )}

          {/* Summary */}
          {report.report_summary && (
            <div className="border border-border rounded-sm p-3">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Summary</h4>
              {renderMarkdown(report.report_summary)}
            </div>
          )}

          {/* Delivery Info */}
          <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <FiSlack className="w-3.5 h-3.5" />
              <span>{report.slack_channel || 'No channel'}</span>
              <DeliveryBadge status={report.slack_delivery_status} />
            </div>
            <span>Generated: {formatDateTime(report.generated_at)}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Agent Info Panel
// ---------------------------------------------------------------------------
function AgentInfoPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <div className="border border-border rounded-sm bg-card p-3">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Agent Status</h3>
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${activeAgentId ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
        <span className="text-sm font-medium">Support Report Agent</span>
        <span className="text-xs text-muted-foreground ml-auto">
          {activeAgentId ? 'Processing...' : 'Ready'}
        </span>
      </div>
      <p className="text-xs text-muted-foreground mt-1">
        Fetches HubSpot ticket data, compiles metrics, and posts to Slack.
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-sm text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------
export default function Page() {
  // State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history'>('dashboard')
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [slackChannel, setSlackChannel] = useState('#support-metrics')
  const [detailReport, setDetailReport] = useState<Report | null>(null)

  // Schedule state
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleLogs, setScheduleLogs] = useState<ExecutionLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)

  // History pagination
  const [historyPage, setHistoryPage] = useState(0)
  const ITEMS_PER_PAGE = 8

  // Load reports from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('hubspot_reports')
    if (stored) {
      try {
        setReports(JSON.parse(stored))
      } catch {
        // ignore
      }
    }
    const storedChannel = localStorage.getItem('hubspot_slack_channel')
    if (storedChannel) {
      setSlackChannel(storedChannel)
    }
  }, [])

  // Persist reports
  useEffect(() => {
    if (reports.length > 0) {
      localStorage.setItem('hubspot_reports', JSON.stringify(reports))
    }
  }, [reports])

  // Load schedule info
  const loadSchedule = useCallback(async () => {
    setScheduleLoading(true)
    try {
      const result = await getSchedule(SCHEDULE_ID)
      if (result.success && result.schedule) {
        setSchedule(result.schedule)
      }
    } catch {
      // ignore
    }
    setScheduleLoading(false)
  }, [])

  const loadScheduleLogs = useCallback(async () => {
    setLogsLoading(true)
    try {
      const result = await getScheduleLogs(SCHEDULE_ID, { limit: 10 })
      if (result.success && Array.isArray(result.executions)) {
        setScheduleLogs(result.executions)
      }
    } catch {
      // ignore
    }
    setLogsLoading(false)
  }, [])

  useEffect(() => {
    loadSchedule()
    loadScheduleLogs()
  }, [loadSchedule, loadScheduleLogs])

  // Toggle schedule
  const handleToggleSchedule = async () => {
    if (!schedule) return
    setScheduleLoading(true)
    try {
      if (schedule.is_active) {
        await pauseSchedule(SCHEDULE_ID)
      } else {
        await resumeSchedule(SCHEDULE_ID)
      }
      // Refresh schedule list to sync UI
      const result = await getSchedule(SCHEDULE_ID)
      if (result.success && result.schedule) {
        setSchedule(result.schedule)
      }
    } catch {
      // ignore
    }
    setScheduleLoading(false)
  }

  // Trigger now
  const handleTriggerNow = async () => {
    setScheduleLoading(true)
    try {
      await triggerScheduleNow(SCHEDULE_ID)
      setSuccessMessage('Schedule triggered. Report will be generated shortly.')
      setTimeout(() => setSuccessMessage(null), 4000)
    } catch {
      // ignore
    }
    setScheduleLoading(false)
  }

  // Generate report
  const handleGenerateReport = async () => {
    setLoading(true)
    setError(null)
    setSuccessMessage(null)
    setActiveAgentId(AGENT_ID)
    try {
      const message = `Generate the daily HubSpot support ticket report. Fetch all recent tickets from HubSpot, compile metrics by status and priority, format a clean summary, and post it to the Slack channel ${slackChannel}.`
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success && result?.response?.result) {
        const data = result.response.result as Record<string, unknown>
        const report: Report = {
          id: Date.now().toString(),
          report_date: (data.report_date as string) || new Date().toISOString().split('T')[0],
          total_open_tickets: typeof data.total_open_tickets === 'number' ? data.total_open_tickets : 0,
          resolved_today: typeof data.resolved_today === 'number' ? data.resolved_today : 0,
          high_priority_count: typeof data.high_priority_count === 'number' ? data.high_priority_count : 0,
          avg_resolution_time: (data.avg_resolution_time as string) || 'N/A',
          tickets_by_priority: (data.tickets_by_priority as Report['tickets_by_priority']) || { high: 0, medium: 0, low: 0 },
          tickets_by_status: (data.tickets_by_status as Report['tickets_by_status']) || { open: 0, in_progress: 0, resolved: 0, closed: 0 },
          tickets_by_category: Array.isArray(data.tickets_by_category) ? (data.tickets_by_category as Report['tickets_by_category']) : [],
          report_summary: (data.report_summary as string) || '',
          slack_delivery_status: (data.slack_delivery_status as string) || 'pending',
          slack_channel: (data.slack_channel as string) || slackChannel,
          generated_at: new Date().toISOString(),
        }
        setReports((prev) => [report, ...prev])
        setSuccessMessage('Report generated successfully and delivered to Slack.')
        setTimeout(() => setSuccessMessage(null), 5000)
      } else {
        setError(result?.error || 'Failed to generate report. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    }
    setActiveAgentId(null)
    setLoading(false)
  }

  // Data to display (sample or real)
  const displayReports = sampleMode ? SAMPLE_REPORTS : reports
  const latestReport = displayReports.length > 0 ? displayReports[0] : null
  const previousReport = displayReports.length > 1 ? displayReports[1] : null

  // Trend helpers
  const openTrend = latestReport && previousReport ? latestReport.total_open_tickets - previousReport.total_open_tickets : null
  const resolvedTrend = latestReport && previousReport ? latestReport.resolved_today - previousReport.resolved_today : null

  // History pagination
  const totalPages = Math.max(1, Math.ceil(displayReports.length / ITEMS_PER_PAGE))
  const pagedReports = displayReports.slice(historyPage * ITEMS_PER_PAGE, (historyPage + 1) * ITEMS_PER_PAGE)

  // Export report text
  const handleExportReport = (report: Report) => {
    const text = [
      `HubSpot Support Report - ${report.report_date}`,
      `Generated: ${formatDateTime(report.generated_at)}`,
      '',
      `Total Open Tickets: ${report.total_open_tickets}`,
      `Resolved Today: ${report.resolved_today}`,
      `High Priority: ${report.high_priority_count}`,
      `Avg Resolution Time: ${report.avg_resolution_time}`,
      '',
      'Priority Breakdown:',
      `  High: ${report.tickets_by_priority?.high ?? 0}`,
      `  Medium: ${report.tickets_by_priority?.medium ?? 0}`,
      `  Low: ${report.tickets_by_priority?.low ?? 0}`,
      '',
      'Status Breakdown:',
      `  Open: ${report.tickets_by_status?.open ?? 0}`,
      `  In Progress: ${report.tickets_by_status?.in_progress ?? 0}`,
      `  Resolved: ${report.tickets_by_status?.resolved ?? 0}`,
      `  Closed: ${report.tickets_by_status?.closed ?? 0}`,
      '',
      'Categories:',
      ...(Array.isArray(report.tickets_by_category) ? report.tickets_by_category.map((c) => `  ${c?.category ?? 'Unknown'}: ${c?.count ?? 0}`) : ['  None']),
      '',
      'Summary:',
      report.report_summary || 'N/A',
      '',
      `Slack: ${report.slack_channel || 'N/A'} (${report.slack_delivery_status || 'N/A'})`,
    ].join('\n')

    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `support-report-${report.report_date}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  // Compute chart data for latest report
  const totalByPriority = latestReport ? (latestReport.tickets_by_priority?.high ?? 0) + (latestReport.tickets_by_priority?.medium ?? 0) + (latestReport.tickets_by_priority?.low ?? 0) : 0
  const totalByStatus = latestReport ? (latestReport.tickets_by_status?.open ?? 0) + (latestReport.tickets_by_status?.in_progress ?? 0) + (latestReport.tickets_by_status?.resolved ?? 0) + (latestReport.tickets_by_status?.closed ?? 0) : 0
  const maxCategory = latestReport && Array.isArray(latestReport.tickets_by_category) ? Math.max(...latestReport.tickets_by_category.map((c) => c?.count ?? 0), 1) : 1

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        {/* Top nav */}
        <header className="border-b border-border bg-card sticky top-0 z-30">
          <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-11">
            <div className="flex items-center gap-3">
              <HiOutlineChartBar className="w-5 h-5 text-primary" />
              <h1 className="text-sm font-semibold">HubSpot Support Reporter</h1>
            </div>

            <div className="flex items-center gap-1">
              {/* Tabs */}
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${activeTab === 'dashboard' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
              >
                Dashboard
              </button>
              <button
                onClick={() => { setActiveTab('history'); setHistoryPage(0); }}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${activeTab === 'history' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}
              >
                Report History
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* Sample Toggle */}
              <label className="flex items-center gap-1.5 cursor-pointer select-none">
                <span className="text-xs text-muted-foreground">Sample Data</span>
                <button
                  role="switch"
                  aria-checked={sampleMode}
                  onClick={() => setSampleMode(!sampleMode)}
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${sampleMode ? 'bg-primary' : 'bg-muted'}`}
                >
                  <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${sampleMode ? 'translate-x-4.5' : 'translate-x-0.5'}`} />
                </button>
              </label>

              {/* Settings */}
              <button
                onClick={() => setSettingsOpen(true)}
                className="p-1.5 hover:bg-muted rounded-sm transition-colors"
                title="Settings"
              >
                <HiOutlineCog6Tooth className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </div>
        </header>

        {/* Banner messages */}
        {error && (
          <div className="max-w-6xl mx-auto px-4 mt-2">
            <div className="flex items-center gap-2 px-3 py-2 text-sm bg-red-50 text-red-700 border border-red-200 rounded-sm">
              <HiOutlineExclamationTriangle className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{error}</span>
              <button onClick={() => setError(null)} className="p-0.5 hover:bg-red-100 rounded-sm">
                <HiOutlineXMark className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
        {successMessage && (
          <div className="max-w-6xl mx-auto px-4 mt-2">
            <div className="flex items-center gap-2 px-3 py-2 text-sm bg-green-50 text-green-700 border border-green-200 rounded-sm">
              <HiOutlineCheckCircle className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1">{successMessage}</span>
              <button onClick={() => setSuccessMessage(null)} className="p-0.5 hover:bg-green-100 rounded-sm">
                <HiOutlineXMark className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <main className="max-w-6xl mx-auto px-4 py-4">
          {/* ============================================= */}
          {/* DASHBOARD TAB */}
          {/* ============================================= */}
          {activeTab === 'dashboard' && (
            <div className="space-y-4">
              {/* Metric Cards */}
              {loading && !latestReport ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              ) : latestReport ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {/* Total Open */}
                  <div className="border border-border rounded-sm bg-card p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">Total Open Tickets</span>
                      <HiOutlineTicket className="w-4 h-4 text-primary" />
                    </div>
                    <p className="text-2xl font-semibold">{latestReport.total_open_tickets}</p>
                    {openTrend !== null && (
                      <div className={`flex items-center gap-0.5 text-xs mt-0.5 ${openTrend > 0 ? 'text-red-600' : openTrend < 0 ? 'text-green-700' : 'text-muted-foreground'}`}>
                        {openTrend > 0 ? <HiOutlineArrowTrendingUp className="w-3.5 h-3.5" /> : openTrend < 0 ? <HiOutlineArrowTrendingDown className="w-3.5 h-3.5" /> : null}
                        <span>{openTrend > 0 ? `+${openTrend}` : openTrend < 0 ? `${openTrend}` : 'No change'} vs prev</span>
                      </div>
                    )}
                  </div>

                  {/* Resolved Today */}
                  <div className="border border-border rounded-sm bg-card p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">Resolved Today</span>
                      <HiOutlineCheckCircle className="w-4 h-4 text-green-600" />
                    </div>
                    <p className="text-2xl font-semibold text-green-700">{latestReport.resolved_today}</p>
                    {resolvedTrend !== null && (
                      <div className={`flex items-center gap-0.5 text-xs mt-0.5 ${resolvedTrend > 0 ? 'text-green-700' : resolvedTrend < 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
                        {resolvedTrend > 0 ? <HiOutlineArrowTrendingUp className="w-3.5 h-3.5" /> : resolvedTrend < 0 ? <HiOutlineArrowTrendingDown className="w-3.5 h-3.5" /> : null}
                        <span>{resolvedTrend > 0 ? `+${resolvedTrend}` : resolvedTrend < 0 ? `${resolvedTrend}` : 'No change'} vs prev</span>
                      </div>
                    )}
                  </div>

                  {/* High Priority */}
                  <div className="border border-border rounded-sm bg-card p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">High Priority</span>
                      <HiOutlineExclamationTriangle className="w-4 h-4 text-red-500" />
                    </div>
                    <p className="text-2xl font-semibold text-red-600">{latestReport.high_priority_count}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Needs attention</p>
                  </div>

                  {/* Avg Resolution Time */}
                  <div className="border border-border rounded-sm bg-card p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-muted-foreground">Avg Resolution</span>
                      <HiOutlineClock className="w-4 h-4 text-purple-500" />
                    </div>
                    <p className="text-2xl font-semibold">{latestReport.avg_resolution_time || 'N/A'}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Resolution time</p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {['Total Open Tickets', 'Resolved Today', 'High Priority', 'Avg Resolution'].map((label) => (
                    <div key={label} className="border border-border rounded-sm bg-card p-3">
                      <span className="text-xs text-muted-foreground">{label}</span>
                      <p className="text-2xl font-semibold text-muted-foreground mt-1">--</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Charts Row */}
              {latestReport && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {/* Priority Distribution */}
                  <div className="border border-border rounded-sm bg-card p-3">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">By Priority</h3>
                    <div className="space-y-1.5">
                      <HorizontalBar label="High" value={latestReport.tickets_by_priority?.high ?? 0} max={totalByPriority} color="hsl(0 70% 50%)" />
                      <HorizontalBar label="Medium" value={latestReport.tickets_by_priority?.medium ?? 0} max={totalByPriority} color="hsl(35 80% 50%)" />
                      <HorizontalBar label="Low" value={latestReport.tickets_by_priority?.low ?? 0} max={totalByPriority} color="hsl(220 75% 50%)" />
                    </div>
                  </div>

                  {/* Status Distribution */}
                  <div className="border border-border rounded-sm bg-card p-3">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">By Status</h3>
                    <div className="space-y-1.5">
                      <HorizontalBar label="Open" value={latestReport.tickets_by_status?.open ?? 0} max={totalByStatus} color="hsl(220 75% 50%)" />
                      <HorizontalBar label="In Progress" value={latestReport.tickets_by_status?.in_progress ?? 0} max={totalByStatus} color="hsl(35 80% 50%)" />
                      <HorizontalBar label="Resolved" value={latestReport.tickets_by_status?.resolved ?? 0} max={totalByStatus} color="hsl(160 65% 40%)" />
                      <HorizontalBar label="Closed" value={latestReport.tickets_by_status?.closed ?? 0} max={totalByStatus} color="hsl(280 55% 55%)" />
                    </div>
                  </div>

                  {/* Category Distribution */}
                  <div className="border border-border rounded-sm bg-card p-3">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">By Category</h3>
                    {Array.isArray(latestReport.tickets_by_category) && latestReport.tickets_by_category.length > 0 ? (
                      <div className="space-y-1.5">
                        {latestReport.tickets_by_category.map((cat, idx) => (
                          <HorizontalBar key={cat?.category ?? idx} label={cat?.category ?? 'Unknown'} value={cat?.count ?? 0} max={maxCategory} color={['hsl(220 75% 50%)', 'hsl(160 65% 40%)', 'hsl(280 55% 55%)', 'hsl(35 80% 50%)', 'hsl(0 70% 50%)'][idx % 5]} />
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">No category data.</p>
                    )}
                  </div>
                </div>
              )}

              {/* Generate Report + Schedule Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <div className="md:col-span-2">
                  <div className="border border-border rounded-sm bg-card p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Generate Report</h3>
                      {latestReport && (
                        <span className="text-xs text-muted-foreground">
                          Last: {formatDateTime(latestReport.generated_at)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">
                      Trigger the agent to fetch current HubSpot ticket data, compile metrics, and post a summary to Slack ({slackChannel}).
                    </p>
                    <button
                      onClick={handleGenerateReport}
                      disabled={loading}
                      className="flex items-center justify-center gap-2 w-full px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-sm hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <HiOutlineArrowPath className="w-4 h-4 animate-spin" />
                          Generating Report...
                        </>
                      ) : (
                        <>
                          <HiOutlinePaperAirplane className="w-4 h-4" />
                          Generate Report Now
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Schedule Status Card */}
                <div className="border border-border rounded-sm bg-card p-3">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Schedule</h3>
                  {scheduleLoading && !schedule ? (
                    <div className="space-y-2">
                      <div className="skeleton-shimmer h-4 w-32 rounded-sm" />
                      <div className="skeleton-shimmer h-3 w-24 rounded-sm" />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <HiOutlineCalendarDays className="w-4 h-4 text-primary" />
                        <span className="text-sm font-medium">
                          {schedule?.cron_expression ? cronToHuman(schedule.cron_expression) : 'Every day at 9:00'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${schedule?.is_active ? 'bg-green-500' : 'bg-muted-foreground'}`} />
                        <span className="text-xs text-muted-foreground">
                          {schedule?.is_active ? 'Active' : 'Paused'}
                        </span>
                      </div>
                      {schedule?.next_run_time && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <HiOutlineClock className="w-3.5 h-3.5" />
                          <span>Next: {formatDateTime(schedule.next_run_time)}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <FiSlack className="w-3.5 h-3.5" />
                        <span>{slackChannel}</span>
                        {latestReport && <DeliveryBadge status={latestReport.slack_delivery_status} />}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Latest Report Summary */}
              {loading && !latestReport ? (
                <SkeletonReport />
              ) : latestReport ? (
                <div className="border border-border rounded-sm bg-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <HiOutlineDocumentText className="w-4 h-4 text-primary" />
                      <h3 className="text-sm font-semibold">Latest Report Summary</h3>
                      <span className="text-xs text-muted-foreground">({formatDate(latestReport.report_date)})</span>
                    </div>
                    <button
                      onClick={() => setDetailReport(latestReport)}
                      className="text-xs text-primary hover:underline"
                    >
                      View Full Report
                    </button>
                  </div>
                  <div className="prose prose-sm max-w-none">
                    {renderMarkdown(latestReport.report_summary || 'No summary available.')}
                  </div>
                </div>
              ) : (
                <div className="border border-border rounded-sm bg-card p-6 text-center">
                  <HiOutlineDocumentText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground mb-1">No reports generated yet</p>
                  <p className="text-xs text-muted-foreground">
                    Click "Generate Report Now" to fetch your HubSpot support metrics and send a summary to Slack.
                  </p>
                </div>
              )}

              {/* Agent Info */}
              <AgentInfoPanel activeAgentId={activeAgentId} />
            </div>
          )}

          {/* ============================================= */}
          {/* REPORT HISTORY TAB */}
          {/* ============================================= */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Report History</h2>
                <span className="text-xs text-muted-foreground">
                  {displayReports.length} report{displayReports.length !== 1 ? 's' : ''}
                </span>
              </div>

              {displayReports.length === 0 ? (
                <div className="border border-border rounded-sm bg-card p-8 text-center">
                  <HiOutlineDocumentText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground mb-1">No report history</p>
                  <p className="text-xs text-muted-foreground">
                    Generate your first report from the Dashboard tab.
                  </p>
                </div>
              ) : (
                <>
                  {/* Table */}
                  <div className="border border-border rounded-sm bg-card overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground">Date</th>
                          <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground">Total</th>
                          <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground">Open</th>
                          <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground">Resolved</th>
                          <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground">High Prio</th>
                          <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground">Avg Time</th>
                          <th className="text-center px-3 py-2 text-xs font-semibold text-muted-foreground">Delivery</th>
                          <th className="text-center px-3 py-2 text-xs font-semibold text-muted-foreground">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {pagedReports.map((report) => (
                          <tr key={report.id} className="hover:bg-muted/20 cursor-pointer transition-colors" onClick={() => setDetailReport(report)}>
                            <td className="px-3 py-2 font-medium text-sm">{formatDate(report.report_date)}</td>
                            <td className="px-3 py-2 text-right">{report.total_open_tickets}</td>
                            <td className="px-3 py-2 text-right">{report.tickets_by_status?.open ?? 0}</td>
                            <td className="px-3 py-2 text-right text-green-700">{report.resolved_today}</td>
                            <td className="px-3 py-2 text-right text-red-600">{report.high_priority_count}</td>
                            <td className="px-3 py-2 text-right text-muted-foreground">{report.avg_resolution_time || 'N/A'}</td>
                            <td className="px-3 py-2 text-center">
                              <DeliveryBadge status={report.slack_delivery_status} />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleExportReport(report)
                                }}
                                className="text-xs text-primary hover:underline"
                                title="Download as text"
                              >
                                Export
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        Page {historyPage + 1} of {totalPages}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setHistoryPage((p) => Math.max(0, p - 1))}
                          disabled={historyPage === 0}
                          className="p-1.5 border border-border rounded-sm hover:bg-muted disabled:opacity-30 transition-colors"
                        >
                          <FiChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setHistoryPage((p) => Math.min(totalPages - 1, p + 1))}
                          disabled={historyPage >= totalPages - 1}
                          className="p-1.5 border border-border rounded-sm hover:bg-muted disabled:opacity-30 transition-colors"
                        >
                          <FiChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Agent Info */}
              <AgentInfoPanel activeAgentId={activeAgentId} />
            </div>
          )}
        </main>

        {/* Settings Modal */}
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          slackChannel={slackChannel}
          setSlackChannel={setSlackChannel}
          schedule={schedule}
          scheduleLoading={scheduleLoading}
          onToggleSchedule={handleToggleSchedule}
          onTriggerNow={handleTriggerNow}
          logs={scheduleLogs}
          logsLoading={logsLoading}
        />

        {/* Report Detail Modal */}
        <ReportDetailModal report={detailReport} onClose={() => setDetailReport(null)} />
      </div>
    </ErrorBoundary>
  )
}
