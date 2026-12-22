export interface LobbyPlayer {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string;
  decoration: string | null;
  /** Poin peringkat dari leaderboard bila pemain sudah pernah bermain. */
  rankPoints: number | null;
  totalMatches: number;
  winRate: number;
}
