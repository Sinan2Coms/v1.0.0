import { Timestamp } from "firebase/firestore";

export type User = {
  id: string;
  uid: string;
  displayName: string;
  photoURL: string;
  status: 'active' | 'away' | 'offline';
  statusMessage?: string;
  type?: 'user';
  name: string; // Legacy, will be removed
  avatarUrl: string; // Legacy, will be removed
};

export type Channel = {
  id:string;
  name: string;
  type: 'channel';
};

export type Message = {
  id: string;
  chatId: string; // Corresponds to user.id or channel.id
  senderId: string; // Corresponds to user.id
  content: string;
  timestamp: string | Date | Timestamp;
  reactions?: { [emoji: string]: string[] };
};

export type Chat = User | Channel;
