
"use client";

import React, { useState, useEffect } from 'react';
import {
  SidebarHeader,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  SidebarMenuAction,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Circle, Hash, ShieldX, UserPlus, UserMinus, Search, Moon, Sun, Globe, Edit, LogOut } from 'lucide-react';
import type { Chat, User, Channel } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useTheme } from "next-themes"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import { Input } from '../ui/input';
import { translations } from '@/lib/translations';
import { EditProfileDialog } from './edit-profile-dialog';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';


type UserListProps = {
  currentUser: User;
  onUpdateProfile: (name: string, avatarUrl: string) => void;
  users: User[];
  channels: Channel[];
  friends: string[];
  blockedUsers: string[];
  selectedChat: Chat | null;
  onSelectChat: (chat: Chat) => void;
  onBlockUser: (user: User) => void;
  language: string;
  setLanguage: (lang: string) => void;
  onOpenSettings: () => void;
  t: typeof translations['en'];
};

const getStatusColor = (status: User['status']) => {
  switch (status) {
    case 'active':
      return 'text-green-500 fill-green-500';
    case 'away':
      return 'text-yellow-500 fill-yellow-500';
    case 'offline':
      return 'text-gray-500 fill-gray-500';
    default:
      return 'text-gray-500 fill-gray-500';
  }
};

export function UserList({ currentUser, onUpdateProfile, users, channels, friends, blockedUsers, selectedChat, onSelectChat, onBlockUser, language, setLanguage, onOpenSettings, t }: UserListProps) {
  const { setTheme, theme } = useTheme()
  const [mounted, setMounted] = useState(false);
  const [friendSearch, setFriendSearch] = useState('');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const auth = useAuth();
  const router = useRouter();
  
  const friendUsers = users.filter(u => friends.includes(u.id));
  const otherUsers = users.filter(u => !friends.includes(u.id));

  const filteredFriends = friendUsers.filter(user =>
    user.name.toLowerCase().includes(friendSearch.toLowerCase())
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  }


  return (
    <>
    <div className="flex h-full flex-col">
      <SidebarHeader className="flex items-center justify-between p-4">
        <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold font-headline">COMS</h1>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <Globe className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup value={language} onValueChange={setLanguage}>
                  <DropdownMenuRadioItem value="en">English</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="tr">Türkçe</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
        </div>
        <div className="md:hidden">
            <SidebarTrigger />
        </div>
      </SidebarHeader>
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t.channels}</SidebarGroupLabel>
          <SidebarMenu>
            {channels.map(channel => (
              <SidebarMenuItem key={channel.id}>
                <SidebarMenuButton
                  onClick={() => onSelectChat(channel)}
                  isActive={selectedChat?.id === channel.id}
                >
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  <span>{channel.name}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t.friends}</SidebarGroupLabel>
            <div className="px-2 pt-0 pb-2">
                <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder={t.search} className="pl-9 bg-background h-8" value={friendSearch} onChange={(e) => setFriendSearch(e.target.value)} />
                </div>
            </div>
          <SidebarMenu>
            {filteredFriends.map(user => (
              <SidebarMenuItem key={user.id}>
                <SidebarMenuButton
                  onClick={() => onSelectChat(user)}
                  isActive={selectedChat?.id === user.id}
                >
                  <div className="relative">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={user.photoURL} alt={user.displayName} />
                      <AvatarFallback>{user.displayName.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <Circle className={cn('absolute bottom-0 right-0 h-2.5 w-2.5 border-2 border-sidebar-background rounded-full', getStatusColor(user.status))} />
                  </div>
                  <span className="truncate">{user.displayName}</span>
                </SidebarMenuButton>
                 <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuAction>
                      <MoreHorizontal />
                    </SidebarMenuAction>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={() => onBlockUser(user)}>
                      <ShieldX className="mr-2 h-4 w-4" />
                      <span>{blockedUsers.includes(user.id) ? t.unblock : t.block}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">
                      <UserMinus className="mr-2 h-4 w-4" />
                      <span>{t.removeFriend}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        
        <SidebarGroup>
          <SidebarGroupLabel>{t.otherUsers}</SidebarGroupLabel>
          <SidebarMenu>
            {otherUsers.map(user => (
              <SidebarMenuItem key={user.id}>
                <SidebarMenuButton
                  onClick={() => onSelectChat(user)}
                  isActive={selectedChat?.id === user.id}
                >
                  <div className="relative">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={user.photoURL} alt={user.displayName} />
                      <AvatarFallback>{user.displayName.charAt(0)}</AvatarFallback>
                    </Avatar>
                     <Circle className={cn('absolute bottom-0 right-0 h-2.5 w-2.5 border-2 border-sidebar-background rounded-full', getStatusColor(user.status))} />
                  </div>
                  <span className="truncate">{user.displayName}</span>
                </SidebarMenuButton>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuAction>
                      <MoreHorizontal />
                    </SidebarMenuAction>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>
                        <UserPlus className="mr-2 h-4 w-4" />
                        <span>{t.addFriend}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onBlockUser(user)}>
                      <ShieldX className="mr-2 h-4 w-4" />
                      <span>{blockedUsers.includes(user.id) ? t.unblock : t.block}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-2">
        <div className="flex items-center justify-between w-full">
            <Button variant="ghost" className="h-auto p-2 flex-1 justify-start">
              <div className="flex items-center gap-3 w-full">
                <div className="relative">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={currentUser.photoURL} alt={currentUser.displayName} />
                    <AvatarFallback>{currentUser.displayName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <Circle className={cn('absolute bottom-0 right-0 h-3 w-3 border-2 border-sidebar-background rounded-full', getStatusColor(currentUser.status))} />
                </div>
                <div className="flex-1 text-left overflow-hidden">
                  <p className="font-semibold truncate">{currentUser.displayName}</p>
                  <p className="text-xs text-muted-foreground truncate">{currentUser.statusMessage}</p>
                </div>
              </div>
            </Button>
            <div className="flex items-center">
                {mounted && (
                    <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
                        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                        <span className="sr-only">Toggle Theme</span>
                    </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-9 w-9">
                        <MoreHorizontal className="h-5 w-5 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56 mb-2">
                    <DropdownMenuLabel>{t.myAccount}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setIsEditProfileOpen(true)}>
                        <Edit className="mr-2 h-4 w-4" />
                        <span>{t.editProfile}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={onOpenSettings}>{t.settings}</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive" onClick={handleLogout}>
                        <LogOut className="mr-2 h-4 w-4" />
                        <span>{t.logOut}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
      </SidebarFooter>
    </div>
    <EditProfileDialog
        open={isEditProfileOpen}
        onOpenChange={setIsEditProfileOpen}
        user={currentUser}
        onSave={onUpdateProfile}
    />
    </>
  );
}
