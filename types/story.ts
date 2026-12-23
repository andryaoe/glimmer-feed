export type TemplateStyle = "highlight" | "editorial" | "postcard" | "stat";

export interface Story {
  id: string;
  type: "verified" | "community";
  title: string;
  summary: string | null;
  image_url: string;
  source_url: string | null;
  source_name: string;
  category: string;
  country: string;
  template_style: TemplateStyle;
  highlight_word: string | null;
  author_name: string | null;
  likes_count: number;
  comments_count: number;
  ripples_count: number;
  flag_count: number;
  created_at: string;
}

export interface CommentItem {
  id: string;
  story_id: string;
  parent_id: string | null;
  author_name: string;
  body: string;
  hearts_count: number;
  created_at: string;
}

export interface RippleItem {
  id: string;
  story_id: string;
  author_name: string;
  action_note: string;
  created_at: string;
}

export interface RejectedLog {
  id: string;
  title: string;
  source_name: string;
  reason: string;
  created_at: string;
}

export interface WhisperItem {
  id: string;
  author_name: string;
  city: string;
  message: string;
  warmth_count: number;
  replies_count: number;
  created_at: string;
}

export interface WhisperReply {
  id: string;
  whisper_id: string;
  author_name: string;
  body: string;
  created_at: string;
}
