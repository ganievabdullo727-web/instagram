export type ReportType = 'USER' | 'POST' | 'REEL' | 'STORY' | 'COMMENT'
export type ReportReason = 'SPAM' | 'ABUSE' | 'NUDITY' | 'VIOLENCE' | 'FAKE' | 'OTHER'

export type ReportInput = { type: ReportType; id: string; reason: ReportReason; text: string }
