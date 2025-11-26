export type User = {
  id: string;
  uid: string;
  name: string;
  displayName: string;
  avatarUrl: string;
  photoURL: string;
  status: 'active' | 'away' | 'offline';
  statusMessage?: string;
  type?: 'user';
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
  timestamp: string;
  reactions?: { [emoji: string]: string[] };
};

export type Chat = User | Channel;
