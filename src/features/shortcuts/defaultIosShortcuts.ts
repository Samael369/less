export interface DefaultShortcutSeed {
  id: string;
  label: string;
  urlScheme: string;
}

export const DEFAULT_IOS_SHORTCUTS: DefaultShortcutSeed[] = [
  { id: "ios.messages", label: "Messages", urlScheme: "sms://" },
  { id: "ios.phone", label: "Phone", urlScheme: "tel://" },
  { id: "ios.notes", label: "Notes", urlScheme: "mobilenotes://" },
  { id: "ios.maps", label: "Maps", urlScheme: "maps://" },
  { id: "ios.mail", label: "Mail", urlScheme: "message://" },
  { id: "ios.calendar", label: "Calendar", urlScheme: "calshow://" },
  { id: "ios.instagram", label: "Instagram", urlScheme: "instagram://" },
  { id: "ios.youtube", label: "YouTube", urlScheme: "youtube://" },
  { id: "ios.telegram", label: "Telegram", urlScheme: "tg://" },
  { id: "ios.spotify", label: "Spotify", urlScheme: "spotify://" },
  { id: "ios.notion", label: "Notion", urlScheme: "notion://" },
];
