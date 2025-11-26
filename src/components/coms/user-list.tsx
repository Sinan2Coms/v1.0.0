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
  SidebarFooter,
  SidebarTrigger,
  SidebarMenuAction,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Circle, Hash, ShieldX, UserPlus, UserMinus, Search, Moon, Sun } from 'lucide-react';
import { currentUser } from '@/lib/data';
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
} from "@/components/ui/dropdown-menu"
import { Input } from '../ui/input';


type UserListProps = {
  users: User[];
  channels: Channel[];
  friends: string[];
  blockedUsers: string[];
  selectedChat: Chat | null;
  onSelectChat: (chat: Chat) => void;
  onBlockUser: (user: User) => void;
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

export function UserList({ users, channels, friends, blockedUsers, selectedChat, onSelectChat, onBlockUser }: UserListProps) {
  const { setTheme, theme } = useTheme()
  const [mounted, setMounted] = useState(false);
  const friendUsers = users.filter(u => friends.includes(u.id));
  const otherUsers = users.filter(u => !friends.includes(u.id));
  
  useEffect(() => {
    setMounted(true);
  }, []);


  return (
    <div className="flex h-full flex-col">
      <SidebarHeader className="flex items-center justify-between p-4">
        <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold font-headline">COMS</h1>
        </div>
        <div className="md:hidden">
            <SidebarTrigger />
        </div>
      </SidebarHeader>
      <div className="p-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search" className="pl-9 bg-background" />
        </div>
      </div>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Channels</SidebarGroupLabel>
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
          <SidebarGroupLabel>Friends</SidebarGroupLabel>
          <SidebarMenu>
            {friendUsers.map(user => (
              <SidebarMenuItem key={user.id}>
                <SidebarMenuButton
                  onClick={() => onSelectChat(user)}
                  isActive={selectedChat?.id === user.id}
                >
                  <div className="relative">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={user.avatarUrl} alt={user.name} />
                      <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <Circle className={cn('absolute bottom-0 right-0 h-2.5 w-2.5 border-2 border-sidebar-background rounded-full', getStatusColor(user.status))} />
                  </div>
                  <span className="truncate">{user.name}</span>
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
                      <span>{blockedUsers.includes(user.id) ? 'Unblock' : 'Block'}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive">
                      <UserMinus className="mr-2 h-4 w-4" />
                      <span>Remove Friend</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
        
        <SidebarGroup>
          <SidebarGroupLabel>Other Users</SidebarGroupLabel>
          <SidebarMenu>
            {otherUsers.map(user => (
              <SidebarMenuItem key={user.id}>
                <SidebarMenuButton
                  onClick={() => onSelectChat(user)}
                  isActive={selectedChat?.id === user.id}
                >
                  <div className="relative">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={user.avatarUrl} alt={user.name} />
                      <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                     <Circle className={cn('absolute bottom-0 right-0 h-2.5 w-2.5 border-2 border-sidebar-background rounded-full', getStatusColor(user.status))} />
                  </div>
                  <span className="truncate">{user.name}</span>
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
                        <span>Add Friend</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onBlockUser(user)}>
                      <ShieldX className="mr-2 h-4 w-4" />
                      <span>{blockedUsers.includes(user.id) ? 'Unblock' : 'Block'}</span>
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
                    <AvatarImage src={currentUser.avatarUrl} alt={currentUser.name} />
                    <AvatarFallback>{currentUser.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <Circle className={cn('absolute bottom-0 right-0 h-3 w-3 border-2 border-sidebar-background rounded-full', getStatusColor(currentUser.status))} />
                </div>
                <div className="flex-1 text-left overflow-hidden">
                  <p className="font-semibold truncate">{currentUser.name}</p>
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
                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem>Edit Profile</DropdownMenuItem>
                    <DropdownMenuItem>Settings</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-destructive">Log Out</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
      </SidebarFooter>
    </div>
  );
}
