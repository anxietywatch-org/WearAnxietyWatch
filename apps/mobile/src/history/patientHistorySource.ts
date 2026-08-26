export interface PatientHistoryRecord {
  id: string;
  dateLabel: string;
  timeLabel: string;
  intensityLabel: string;
  triggerLabel: string;
  durationLabel: string;
}

export interface PatientHistorySource {
  load: () => Promise<PatientHistoryRecord[]>;
}
