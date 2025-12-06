
import { Timestamp } from "firebase/firestore";

export type User = {
  id: string;
  uid: string;
  displayName: string;
  photoURL: string;
  status: 'active' | 'away' | 'busy' | 'offline';
  statusMessage?: string;
  type?: 'user';
  name: string; // Kept for wider compatibility, but prefer displayName
  friends?: string[];
  friendRequestsSent?: string[];
  friendRequestsReceived?: string[];
  blockedUsers?: string[];
};

export type Channel = {
  id:string;
  name: string;
  type: 'channel';
  channelType: 'text' | 'voice';
};

export type Message = {
  id: string;
  chatId: string; // Corresponds to user.id or channel.id
  senderId: string; // Corresponds to user.id
  content?: string;
  imageUrl?: string;
  timestamp: Timestamp;
  reactions?: { [emoji: string]: string[] };
};

export type Chat = User | Channel;

export type TypingStatus = {
    [uid: string]: Timestamp;
}
