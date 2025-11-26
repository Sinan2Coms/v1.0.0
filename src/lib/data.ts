import { User, Channel, Message } from './types';

// This file contains static data and is now mostly deprecated.
// User and channel data will be fetched from Firestore.
// Some data like friends, blocked users, and messages might still be used for prototyping.

export const currentUser: User = {
  id: 'user-1',
  name: 'You',
  avatarUrl: 'https://picsum.photos/seed/1/200/200',
  status: 'active',
  statusMessage: 'Building COMS!',
  type: 'user'
};

export const users: User[] = []; // This will be populated from Firestore

export const channels: Channel[] = [
  { id: 'channel-1', name: 'general', type: 'channel' },
  { id: 'channel-2', name: 'random', type: 'channel' },
  { id: 'channel-3', name: 'dev-team', type: 'channel' },
];

export const friends = ['user-2', 'user-3', 'user-5'];

export let blockedUsers: string[] = ['user-4'];

export const messages: Message[] = [
    { id: 'msg-1', chatId: 'user-2', senderId: 'user-2', content: 'Hey, how is it going?', timestamp: '10:30 AM', reactions: { '👍': ['user-1'] } },
    { id: 'msg-2', chatId: 'user-2', senderId: 'user-1', content: 'Pretty good! Just working on the new chat app.', timestamp: '10:31 AM' },
    { id: 'msg-3', chatId: 'user-2', senderId: 'user-2', content: 'Oh cool! How is that coming along?', timestamp: '10:31 AM', reactions: { '❤️': ['user-1', 'user-5'] } },
    { id: 'msg-4', chatId: 'user-2', senderId: 'user-1', content: 'It\'s shaping up nicely. The UI is looking clean.', timestamp: '10:32 AM' },
    { id: 'msg-5', chatId: 'user-3', senderId: 'user-3', content: 'Did you see the latest designs?', timestamp: '11:00 AM' },
    { id: 'msg-6', chatId: 'user-5', senderId: 'user-1', content: 'Are we still on for the meeting at 2 PM?', timestamp: '1:15 PM' },
    { id: 'msg-7', chatId: 'user-5', senderId: 'user-5', content: 'Yep, see you then!', timestamp: '1:16 PM', reactions: { '🎉': ['user-1'] } },
    { id: 'msg-8', chatId: 'channel-1', senderId: 'user-2', content: 'Hello everyone!', timestamp: '9:00 AM' },
    { id: 'msg-9', chatId: 'channel-1', senderId: 'user-5', content: 'Good morning!', timestamp: '9:01 AM', reactions: { '👋': ['user-2', 'user-3'] } },
    { id: 'msg-10', chatId: 'channel-2', senderId: 'user-3', content: 'Anyone have a good movie recommendation?', timestamp: '12:00 PM' },
    { id: 'msg-11', chatId: 'channel-3', senderId: 'user-1', content: 'Pushing the latest commit now.', timestamp: '3:00 PM' },
    { id: 'msg-12', chatId: 'channel-3', senderId: 'user-7', content: 'Roger that. I\'ll pull and review.', timestamp: '3:01 PM' },
    { id: 'msg-13', chatId: 'user-4', senderId: 'user-4', content: 'This message should be blocked.', timestamp: 'Yesterday' },
];
