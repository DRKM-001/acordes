export type Song = {
  id: string;
  title: string;
  artist: string | null;
  key: string | null;
  capo: number | null;
  tempo: number | null;
  time_sig: string | null;
  tags: string[] | null;
  content: string;
  scripture: string | null;
  ccli: string | null;
  reference_url: string | null;
  notes: string | null;
  is_public: boolean;
  created_by: string | null;
  org_id?: string | null;
  created_at: string;
  updated_at: string;
};

export type OrgRole = "owner" | "admin" | "member";

export type Organization = {
  id: string;
  slug: string;
  name: string;
  avatar_url: string | null;
  is_personal: boolean;
  /** "group" (band, church) or "artist" (an artist profile). */
  kind: "group" | "artist";
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type OrgMember = {
  org_id: string;
  user_id: string;
  role: OrgRole;
  created_at: string;
};

export type OrgInvite = {
  token: string;
  org_id: string;
  role: "admin" | "member";
  created_by: string | null;
  expires_at: string;
  revoked: boolean;
  uses: number;
  email: string | null;
  created_at: string;
};

export type Setlist = {
  id: string;
  org_id: string | null;
  name: string;
  event_date: string | null;
  notes: string | null;
  is_public: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type SetlistSong = {
  setlist_id: string;
  song_id: string;
  position: number;
  key_override: string | null;
  songs?: Song;
};

export type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
};

export type Event = {
  id: string;
  org_id: string;
  name: string;
  starts_at: string | null;
  place: string | null;
  notes: string | null;
  is_public: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type EventItem = {
  id: string;
  event_id: string;
  position: number;
  setlist_id: string | null;
  song_id: string | null;
  key_override: string | null;
};
