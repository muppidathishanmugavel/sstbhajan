export type AppRoute =
  | 'home'
  | 'collections'
  | 'categories'
  | 'all-songs'
  | 'favourites'
  | 'continue'
  | 'contribute'
  | 'suggest'
  | 'offline'
  | 'settings'
  | 'about'
  | 'reader'
  | 'admin';

export interface Category {
  id: string;
  name_ta: string;
  slug: string;
  description_ta: string;
  icon_key: string;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Song {
  id: string;
  title: string;
  normalized_title: string;
  category_id: string;
  lyrics: string;
  author?: string;
  notes?: string;
  source_pdf_url?: string;
  source_pdf_name?: string;
  is_featured: boolean;
  book_page_order: number;
  status: 'published' | 'draft' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface ReadingProgress {
  id: string; // 'current'
  song_id: string;
  song_title: string;
  category_id: string;
  page_index: number;
  font_size: number;
  updated_at: string;
}

export interface BookmarkItem {
  song_id: string;
  page_index: number;
  note?: string;
  created_at: string;
}

export interface SongSubmission {
  id: string;
  submission_type: 'typed' | 'upload';
  title: string;
  category_id: string | null;
  category_name_ta: string;
  lyrics: string;
  author?: string;
  notes?: string;
  contact_info?: string;
  file_url?: string;
  file_name?: string;
  file_type?: string;
  extracted_text?: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_note?: string;
  published_song_id?: string | null;
  created_at: string;
  reviewed_at?: string | null;
}

export type SuggestionReportType = 'new_song' | 'spelling_correction' | 'other';

export interface SongSuggestion {
  id: string;
  report_type: SuggestionReportType;
  related_song_id?: string | null;
  song_name: string;
  deity_name: string;
  details_or_lyrics?: string;
  source_reference?: string;
  sender_name: string;
  sender_area: string;
  sender_mobile: string;
  contact_info?: string;
  attachment_urls?: string[];
  attachment_names?: string[];
  status: 'pending' | 'reviewed' | 'added' | 'dismissed';
  admin_note?: string;
  created_at: string;
  reviewed_at?: string | null;
}

export interface ContributionLog {
  id: string;
  action_type: string;
  target_type: string;
  target_id?: string | null;
  summary_ta: string;
  actor_user_id?: string | null;
  created_at: string;
}

export interface SubscriberRecord {
  id: string;
  email: string;
  name?: string;
  village?: string;
  district?: string;
  installed_pwa: boolean;
  notification_enabled: boolean;
  preferred_time: string;
  push_subscription_json?: string;
  device_info?: string;
  created_at: string;
  updated_at?: string;
}

export interface OfflineOutboxItem {
  id: string;
  kind: 'submission' | 'suggestion' | 'subscriber';
  payload: Record<string, unknown>;
  file_blob?: Blob;
  file_name?: string;
  file_type?: string;
  attachment_blobs?: Array<{ blob: Blob; name: string; type: string }>;
  created_at: string;
}

export interface OfflineCategoryDownload {
  category_id: string;
  downloaded_at: string;
  song_count: number;
}
