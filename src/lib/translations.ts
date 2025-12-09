
export const translations = {
    en: {
      channels: 'Channels',
      friends: 'Friends',
      requests: 'Requests',
      otherUsers: 'Other Users',
      noFriends: 'Add some friends to get started!',
      noFriendsFound: 'No matching friends found',
      search: 'Search',
      addFriend: 'Add Friend',
      removeFriend: 'Remove Friend',
      deleteMessage: 'Delete Message',
      pending: 'Pending',
      cancelRequest: 'Cancel Request',
      acceptRequest: 'Accept Request',
      declineRequest: 'Decline Request',
      requestSent: 'Request Sent',
      friendRequestTo: 'Friend request to',
      wasSent: 'was sent',
      requestCancelled: 'Request Cancelled',
      yourFriendRequestTo: 'Your friend request to',
      wasCancelled: 'was cancelled',
      friendAdded: 'Friend Added',
      youAreNowFriendsWith: 'You are now friends with',
      requestDeclined: 'Request Declined',
      youDeclinedRequestFrom: 'You declined the friend request from',
      friendRemoved: 'Friend Removed',
      hasBeenRemoved: 'has been removed from your friends',
      blockUser: 'Block User',
      unblockUser: 'Unblock User',
      hasBeenBlocked: 'has been blocked',
      hasBeenUnblocked: 'has been unblocked',
      myAccount: 'My Account',
      editProfile: 'Edit Profile',
      settings: 'Settings',
      logOut: 'Log Out',
      whatsNew: "What's New",
      whatsNewTitle: "What's New",
      whatsNewDescription: "Here’s a summary of the latest updates and improvements.",
      badgeNew: 'New',
      badgeFix: 'Fix',
      badgeUpdate: 'Update',
      changelog: [
        {
          version: '1.9.1',
          date: 'July 2024',
          changes: [
            { "type": "fix", "description": "Resolved all critical LiveKit context errors ('No room provided', 'No TrackRef') that caused the application to crash when joining a voice channel." },
            { "type": "update", "description": "Completely refactored the voice chat and screen sharing architecture for significantly improved stability and reliability." },
            { "type": "fix", "description": "Ensured that multi-user voice and screen sharing sessions are now stable and functional between multiple browsers without client-side exceptions." }
          ]
        },
        {
          version: '1.9.0',
          date: 'July 2024',
          changes: [
            { type: 'fix', description: 'Resolved critical React Hook order and context errors that caused application-wide crashes, ensuring layout stability.' },
            { type: 'fix', description: 'Corrected a persistent bug that left text channels as a blank, unusable page. Chat view now renders correctly for all channels.' },
            { type: 'fix', description: 'Stabilized application dependencies by resolving all `ERESOLVE` conflicts between React, Next.js, and other packages.' },
          ]
        },
        {
          version: '1.8.9',
          date: 'July 2024',
          changes: [
            { type: 'update', description: 'Major UI/UX overhaul for voice chat. Participants are now seamlessly integrated into the main sidebar for a cleaner experience.' },
            { type: 'fix', description: 'Removed the disruptive pop-out voice panel. The main view is now correctly replaced by the screen share when active.' },
            { type: 'fix', description: 'Resolved all critical runtime errors and crashes related to LiveKit hooks and context, ensuring voice and screen share stability.' },
          ]
        },
        {
          version: '1.8.8',
          date: 'July 2024',
          changes: [
            { type: 'fix', description: 'Application rollback to a stable state to address recent deployment and runtime critical errors.' },
            { type: 'update', description: 'Voice chat, video chat, and screen sharing features have been temporarily disabled. They will be re-introduced in a future update after a full-scale rework to ensure stability.' },
          ]
        },
        {
          version: '1.8.7',
          date: 'July 2024',
          changes: [
            { type: 'update', description: 'The LiveKit voice and screen share panel is now a fixed, larger width for better usability.' },
            { type: 'fix', description: 'Consolidated all screen share and participant view logic into a single component, finally resolving all context and rendering bugs.' },
            { type: 'feature', description: 'When a screen share is active, it is now displayed in a large, primary view instead of being confined to the side panel.' },
          ]
        },
        {
          version: '1.8.6',
          date: 'July 2024',
          changes: [
            { type: 'feature', description: 'Integrated LiveKit to provide stable, professional-grade voice chat and screen sharing.' },
            { type: 'fix', description: 'Resolved all outstanding WebRTC, presence, and real-time communication bugs by replacing the manual implementation with LiveKit.' },
            { type: 'update', description: 'Voice and screen sharing are now fully functional and reliable.' },
          ]
        },
        {
          version: '1.8.5',
          date: 'July 2024',
          changes: [
            { type: 'fix', description: 'Rollback of unstable WebRTC and presence features to improve application stability.' },
            { type: 'update', description: 'Voice chat, screen sharing, and real-time status indicators are temporarily disabled for rework.' },
            { type: 'fix', description: 'Resolved critical errors related to mixed import/exports and incorrect hook usage.' },
          ]
        },
        {
          version: '1.8.4',
          date: 'July 2024',
          changes: [
            { type: 'fix', description: 'Complete overhaul of the WebRTC and presence systems to fix all audio, screen sharing, and user status issues.' },
            { type: 'feature', description: 'Voice chat is now stable and fully functional.' },
            { type: 'feature', description: 'Screen sharing is now stable and viewable by other users.' },
            { type: 'feature', description: 'Added a speaking indicator (glowing avatar) for users in voice chat.' },
          ]
        },
        {
          version: '1.8.3',
          date: 'July 2024',
          changes: [
            { type: 'feature', description: 'Users can now manually set their status (Online, Away, Busy, Offline) via a new dropdown menu on their profile.' },
            { type: 'fix', description: 'Permanently resolved the critical bug that caused users to incorrectly appear as "offline" by replacing the automatic presence system with manual controls.' },
            { type: 'update', description: 'Screen sharing and voice channel participant lists are now fully stable and functional.' },
          ]
        },
        {
          version: '1.8.2',
          date: 'July 2024',
          changes: [
            { type: 'feature', description: 'Added clear error notifications when microphone or screen share permissions are denied.' },
            { type: 'fix', description: 'Resolved a critical bug where the current user would not appear in the voice channel participant list.' },
            { type: 'fix', description: 'Corrected state management issues that caused users to sometimes appear offline incorrectly.' },
            { type: 'update', description: 'Overhauled the WebRTC and presence systems for significantly improved stability and reliability.' },
          ]
        },
        {
          version: '1.8.1',
          date: 'July 2024',
          changes: [
            { type: 'fix', description: 'Fixed a critical bug that caused users\' online/offline status to be displayed incorrectly.' },
            { type: 'update', description: 'The presence system has been overhauled to be more reliable and accurate.' },
          ]
        },
        {
          version: '1.8.0',
          date: 'July 2024',
          changes: [
            { type: 'feature', description: 'Multi-user voice chat is now fully functional in the \'general\' channel. Join and talk with your friends in real-time!' },
            { type: 'feature', description: 'Screen sharing is now live! Broadcast your screen to everyone in the voice channel.' },
            { type: 'update', description: 'Complete WebRTC integration for robust peer-to-peer communication.' },
            { type: 'fix', description: 'Fixed an infinite loading bug caused by incomplete WebRTC logic.' },
          ]
        },
        {
          version: '1.7.6',
          date: 'July 2024',
          changes: [
            { type: 'feature', description: 'Implemented a full friend request system (send, accept, decline, cancel).' },
            { type: 'feature', description: 'Users can now delete their own messages with a clean hover-over action.' },
            { type: 'feature', description: 'Added microphone playback to the mic test in settings.'},
            { type: 'feature', description: 'Added a dismissible notification for new app updates.' },
            { type: 'fix', description: 'Resolved permission errors blocking friend removal and other actions.' },
            { type: 'fix', description: 'Message list now automatically scrolls to the bottom on new messages.' },
            { type: 'fix', description: 'Chat layout is now fixed, preventing the input box from scrolling out of view.' },
            { type: 'update', description: 'Major UI overhaul for a cleaner, more professional look and feel.' },
            { type: 'update', description: 'Separated users into "Friends" and "Other Users" lists for clarity.' },
          ]
        },
        {
          version: '1.7.5',
          date: 'July 2024',
          changes: [
            { type: 'update', description: 'Temporarily disabled image and screen sharing features to address a persistent bug. They will be re-enabled once a reliable fix is implemented.' },
          ]
        },
        {
          version: '1.7.2',
          date: 'July 2024',
          changes: [
            { type: 'feature', description: 'Added a "What\'s New" changelog to keep you updated on all the latest features and fixes.' },
            { type: 'update', description: 'Removed the "dev-team" channel from the default list.' },
          ]
        },
        {
          version: '1.7.1',
          date: 'July 2024',
          changes: [
            { type: 'fix', description: 'Resolved a permissions issue that prevented default channels from being created.' },
            { type: 'update', description: 'Refined the app startup sequence for better reliability.' },
          ],
        },
        {
          version: '1.7',
          date: 'July 2024',
          changes: [
            { type: 'feature', description: 'The welcome screen is now perfectly centered and remains until a chat is selected.' },
            { type: 'fix', description: 'Improved layout consistency on different screen sizes.' },
          ],
        },
        {
          version: '1.6',
          date: 'June 2024',
          changes: [
            { type: 'feature', description: 'Implemented real-time messaging for instant communication.' },
            { type: 'feature', description: 'Added user and channel lists with live status updates.' },
            { type: 'feature', description: 'User authentication is now fully integrated and secure.' },
          ],
        },
      ],
      joinVoice: 'Join Voice',
      voiceConnected: 'Voice Connected',
      messagePlaceholder: 'Type a message...',
      blockedMessagePlaceholder: 'You cannot send messages to a blocked user.',
      userVolume: 'User Volume',
      mute: 'Mute',
      unmute: 'Unmute',
      leaveCall: 'Leave Call',
      reactionLimitTitle: 'Reaction Limit Reached',
      reactionLimitDesc: 'You can only add up to 9 unique reactions per message.',
      voiceAndVideo: 'Input/Output',
      inputDevice: 'Input Device',
      outputDevice: 'Output Device',
      inputVolume: 'Input Volume',
      outputVolume: 'Output Volume',
      noDevice: 'No device',
      testMic: 'Test Mic',
      stopTest: 'Stop Test',
      notifications: 'Notifications',
      updateNotifications: 'Update Notifications',
      updateNotificationsDesc: 'Show an indicator for new updates.',
      featureUnderConstructionTitle: 'Feature Under Construction',
      featureUnderConstructionDesc: "This feature is currently being built and will be available soon.",
      loginTitle: 'Login',
      loginDescription: 'Enter your email below to login to your account',
      emailLabel: 'Email',
      passwordLabel: 'Password',
      forgotPassword: 'Forgot your password?',
      loginButton: 'Login',
      loginWithGoogle: 'Login with Google',
      noAccount: "Don't have an account?",
      signUpLink: 'Sign up',
      registerTitle: 'Sign Up',
      registerDescription: 'Enter your information to create an account',
      firstNameLabel: 'First name',
      lastNameLabel: 'Last name',
      createAccountButton: 'Create an account',
      signUpWithGoogle: 'Sign up with Google',
      haveAccount: 'Already have an account?',
      signInLink: 'Sign in',
      tagline: 'Secure Communication, Simplified',
      footerTagline: 'COMS — Worldwide Communication, Reinforced by Security',
    },
    tr: {
      channels: 'Kanallar',
      friends: 'Arkadaşlar',
      requests: 'İstekler',
      otherUsers: 'Diğer Kullanıcılar',
      noFriends: 'Başlamak için birkaç arkadaş ekle!',
      noFriendsFound: 'Eşleşen arkadaş bulunamadı',
      search: 'Ara',
      addFriend: 'Arkadaş Ekle',
      removeFriend: 'Arkadaşı Sil',
      deleteMessage: 'Mesajı Sil',
      pending: 'Bekliyor',
      cancelRequest: 'İsteği İptal Et',
      acceptRequest: 'İsteği Kabul Et',
      declineRequest: 'İsteği Reddet',
      requestSent: 'İstek Gönderildi',
      friendRequestTo: 'Arkadaşlık isteğiniz',
      wasSent: 'gönderildi',
      requestCancelled: 'İstek İptal Edildi',
      yourFriendRequestTo: 'Arkadaşlık isteğiniz',
      wasCancelled: 'iptal edildi',
      friendAdded: 'Arkadaş Eklendi',
      youAreNowFriendsWith: 'Artık arkadaşsınız',
      requestDeclined: 'İstek Reddedildi',
      youDeclinedRequestFrom: 'arkadaşlık isteğini reddettiniz',
      friendRemoved: 'Arkadaş Silindi',
      hasBeenRemoved: 'arkadaşlarınızdan kaldırıldı',
      blockUser: 'Engelle',
      unblockUser: 'Engeli Kaldır',
      hasBeenBlocked: 'engellendi',
      hasBeenUnblocked: 'engeli kaldırıldı',
      myAccount: 'Hesabım',
      editProfile: 'Profili Düzenle',
      settings: 'Ayarlar',
      logOut: 'Oturumu Kapat',
      whatsNew: 'Yenilikler',
      whatsNewTitle: 'Yenilikler',
      whatsNewDescription: "İşte en son güncellemelerin ve iyileştirmelerin bir özeti.",
      badgeNew: 'Yeni',
      badgeFix: 'Düzeltme',
      badgeUpdate: 'Güncelleme',
      changelog: [
        {
          version: '1.9.1',
          date: 'Temmuz 2024',
          changes: [
            { "type": "fix", "description": "Sesli bir sohbete katılırken uygulamanın çökmesine neden olan tüm kritik LiveKit bağlam hataları ('No room provided', 'No TrackRef') çözüldü." },
            { "type": "update", "description": "Sesli sohbet ve ekran paylaşımı mimarisi, önemli ölçüde geliştirilmiş kararlılık ve güvenilirlik için tamamen yeniden düzenlendi." },
            { "type": "fix", "description": "Çok kullanıcılı sesli ve ekran paylaşımı oturumlarının artık istemci tarafı istisnaları olmadan birden fazla tarayıcı arasında kararlı ve işlevsel olması sağlandı." }
          ]
        },
        {
          version: '1.9.0',
          date: 'Temmuz 2024',
          changes: [
            { type: 'fix', description: 'Uygulama genelinde çökmelere neden olan kritik React Hook sıralama ve bağlam hataları çözülerek düzen kararlılığı sağlandı.' },
            { type: 'fix', description: 'Metin kanallarını boş, kullanılamaz bir sayfa olarak bırakan kalıcı bir hata düzeltildi. Sohbet görünümü artık tüm kanallar için doğru şekilde oluşturuluyor.' },
            { type: 'fix', description: 'React, Next.js ve diğer paketler arasındaki tüm `ERESOLVE` çakışmaları çözülerek uygulama bağımlılıkları stabilize edildi.' },
          ]
        },
        {
          version: '1.8.9',
          date: 'Temmuz 2024',
          changes: [
            { type: 'update', description: 'Sesli sohbet için büyük kullanıcı arayüzü/kullanıcı deneyimi revizyonu. Katılımcılar artık daha temiz bir deneyim için ana kenar çubuğuna sorunsuz bir şekilde entegre edilmiştir.' },
            { type: 'fix', description: 'Ayrı, rahatsız edici sesli panel kaldırıldı. Etkin olduğunda ana görünüm artık ekran paylaşımı ile doğru bir şekilde değiştirilir.' },
            { type: 'fix', description: 'LiveKit kancaları ve bağlamıyla ilgili tüm kritik çalışma zamanı hataları ve çökmeleri çözülerek ses ve ekran paylaşımı kararlılığı sağlandı.' },
          ]
        },
        {
          version: '1.8.8',
          date: 'Temmuz 2024',
          changes: [
            { type: 'fix', description: 'Son dağıtım ve çalışma zamanı kritik hatalarını gidermek için uygulama kararlı bir duruma geri alındı.' },
            { type: 'update', description: 'Sesli sohbet, görüntülü sohbet ve ekran paylaşımı özellikleri geçici olarak devre dışı bırakıldı. Kararlılığı sağlamak için tam ölçekli bir yeniden çalışmanın ardından gelecekteki bir güncellemede yeniden sunulacaklar.' },
          ]
        },
        {
          version: '1.8.7',
          date: 'Temmuz 2024',
          changes: [
            { type: 'update', description: 'Daha iyi kullanılabilirlik için LiveKit ses ve ekran paylaşım paneli artık sabit, daha geniş bir genişliğe sahip.' },
            { type: 'fix', description: 'Tüm ekran paylaşımı ve katılımcı görünümü mantığı tek bir bileşende birleştirilerek tüm bağlam ve oluşturma hataları nihayet çözüldü.' },
            { type: 'feature', description: 'Bir ekran paylaşımı etkin olduğunda, artık yan panele sıkıştırılmak yerine geniş, birincil bir görünümde görüntüleniyor.' },
          ]
        },
        {
          version: '1.8.6',
          date: 'Temmuz 2024',
          changes: [
            { type: 'feature', description: 'Kararlı, profesyonel düzeyde sesli sohbet ve ekran paylaşımı sağlamak için LiveKit entegre edildi.' },
            { type: 'fix', description: 'Manuel uygulamayı LiveKit ile değiştirerek tüm WebRTC, mevcudiyet ve gerçek zamanlı iletişim hataları çözüldü.' },
            { type: 'update', description: 'Ses ve ekran paylaşımı artık tamamen işlevsel ve güvenilir.' },
          ]
        },
        {
          version: '1.8.5',
          date: 'Temmuz 2024',
          changes: [
            { type: 'fix', description: 'Uygulama kararlılığını artırmak için kararsız WebRTC ve iletişim özellikleri geri alındı.' },
            { type: 'update', description: 'Sesli sohbet, ekran paylaşımı ve gerçek zamanlı durum göstergeleri yeniden çalışmak üzere geçici olarak devre dışı bırakıldı.' },
            { type: 'fix', description: 'Karışık içe/dışa aktarımlar ve yanlış kanca kullanımıyla ilgili kritik hatalar çözüldü.' },
          ]
        },
        {
          version: '1.8.4',
          date: 'Temmuz 2024',
          changes: [
            { type: 'fix', description: 'Tüm ses, ekran paylaşımı ve kullanıcı durumu sorunlarını gidermek için WebRTC ve iletişim sistemleri tamamen elden geçirildi.' },
            { type: 'feature', description: 'Sesli sohbet artık kararlı ve tam işlevsel.' },
            { type: 'feature', description: 'Ekran paylaşımı artık kararlı ve diğer kullanıcılar tarafından görüntülenebilir.' },
            { type: 'feature', description: 'Sesli sohbetteki kullanıcılar için bir konuşma göstergesi (parlayan avatar) eklendi.' },
          ]
        },
        {
          version: '1.8.3',
          date: 'Temmuz 2024',
          changes: [
            { type: 'feature', description: 'Kullanıcılar artık profillerindeki yeni bir açılır menü aracılığıyla durumlarını manuel olarak ayarlayabilir (Çevrimiçi, Dışarıda, Meşgul, Çevrimdışı).' },
            { type: 'fix', description: 'Kullanıcıların yanlışlıkla "çevrimdışı" olarak görünmesine neden olan kritik hata, otomatik durum sisteminin manuel kontrollerle değiştirilmesiyle kalıcı olarak çözüldü.' },
            { type: 'update', description: 'Ekran paylaşımı ve sesli kanal katılımcı listeleri artık tamamen kararlı ve işlevsel.' },
          ]
        },
        {
          version: '1.8.2',
          date: 'Temmuz 2024',
          changes: [
            { type: 'feature', description: 'Mikrofon veya ekran paylaşımı izinleri reddedildiğinde net hata bildirimleri eklendi.' },
            { type: 'fix', description: 'Mevcut kullanıcının sesli sohbet katılımcı listesinde görünmemesine neden olan kritik bir hata çözüldü.' },
            { type: 'fix', description: 'Kullanıcıların bazen yanlışlıkla çevrimdışı görünmesine neden olan durum yönetimi sorunları düzeltildi.' },
            { type: 'update', description: 'WebRTC ve durum sistemleri, önemli ölçüde geliştirilmiş kararlılık ve güvenilirlik için elden geçirildi.' },
          ]
        },
        {
          version: '1.8.1',
          date: 'Temmuz 2024',
          changes: [
            { type: 'fix', description: 'Kullanıcıların çevrimiçi/çevrimdışı durumlarının yanlış görüntülenmesine neden olan kritik bir hata düzeltildi.' },
            { type: 'update', description: 'Durum sistemi daha güvenilir ve doğru olacak şekilde elden geçirildi.' },
          ]
        },
        {
          version: '1.8.0',
          date: 'Temmuz 2024',
          changes: [
            { type: 'feature', description: 'Çok kullanıcılı sesli sohbet artık \'genel\' kanalında tam olarak işlevsel. Katılın ve arkadaşlarınızla gerçek zamanlı konuşun!' },
            { type: 'feature', description: 'Ekran paylaşımı artık canlı! Ekranınızı sesli kanaldaki herkese yayınlayın.' },
            { type: 'update', description: 'Sağlam eşler arası iletişim için tam WebRTC entegrasyonu.' },
            { type: 'fix', description: 'Eksik WebRTC mantığından kaynaklanan sonsuz yükleme hatası düzeltildi.' },
          ]
        },
        {
          version: '1.7.6',
          date: 'Temmuz 2024',
          changes: [
            { type: 'feature', description: 'Tam bir arkadaşlık isteği sistemi uygulandı (gönderme, kabul etme, reddetme, iptal etme).' },
            { type: 'feature', description: 'Kullanıcılar artık kendi mesajlarını fareyle üzerine gelerek temiz bir şekilde silebilirler.' },
            { type: 'feature', description: 'Ayarlardaki mikrofon testine mikrofon geri dinlemesi eklendi.'},
            { type: 'feature', description: 'Yeni uygulama güncellemeleri için kapatılabilir bir bildirim eklendi.' },
            { type: 'fix', description: 'Arkadaş kaldırmayı ve diğer eylemleri engelleyen izin hataları çözüldü.' },
            { type: 'fix', description: 'Mesaj listesi artık yeni mesajlarda otomatik olarak en alta kayıyor.' },
            { type: 'fix', description: 'Sohbet düzeni düzeltildi, giriş kutusunun görünümden kayması engellendi.' },
            { type: 'update', description: 'Daha temiz, daha profesyonel bir görünüm ve his için büyük kullanıcı arayüzü revizyonu.' },
            { type: 'update', description: 'Kullanıcılar netlik için "Arkadaşlar" ve "Diğer Kullanıcılar" listelerine ayrıldı.' },
          ]
        },
        {
          version: '1.7.5',
          date: 'Temmuz 2024',
          changes: [
            { type: 'update', description: 'Kalıcı bir hatayı gidermek için resim ve ekran paylaşımı özellikleri geçici olarak devre dışı bırakıldı. Güvenilir bir düzeltme uygulandığında yeniden etkinleştirilecektir.' },
          ]
        },
        {
          version: '1.7.2',
          date: 'Temmuz 2024',
          changes: [
            { type: 'feature', description: 'En son özellikler ve düzeltmeler hakkında sizi güncel tutmak için bir "Yenilikler" değişiklik günlüğü eklendi.' },
            { type: 'update', description: '"dev-team" kanalı varsayılan listeden kaldırıldı.' },
          ]
        },
        {
          version: '1.7.1',
          date: 'Temmuz 2024',
          changes: [
            { type: 'fix', description: 'Varsayılan kanalların oluşturulmasını engelleyen bir izin sorunu çözüldü.' },
            { type: 'update', description: 'Daha iyi güvenilirlik için uygulama başlangıç dizisi iyileştirildi.' },
          ]
        },
        {
          version: '1.7',
          date: 'Temmuz 2024',
          changes: [
            { type: 'feature', description: 'Karşılama ekranı artık mükemmel bir şekilde ortalanmış ve bir sohbet seçilene kadar orada kalıyor.' },
            { type: 'fix', description: 'Farklı ekran boyutlarında düzen tutarlılığı iyileştirildi.' },
          ],
        },
        {
          version: '1.6',
          date: 'Haziran 2024',
          changes: [
            { type: 'feature', description: 'Anlık iletişim için gerçek zamanlı mesajlaşma uygulandı.' },
            { type: 'feature', description: 'Canlı durum güncellemeleri ile kullanıcı ve kanal listeleri eklendi.' },
            { type: 'feature', description: 'Kullanıcı kimlik doğrulaması artık tam entegre ve güvenli.' },
          ],
        },
      ],
      joinVoice: 'Sese Katıl',
      voiceConnected: 'Sesli Sohbettesin',
      messagePlaceholder: 'Bir mesaj yaz...',
      blockedMessagePlaceholder: 'Engellenen bir kullanıcıya mesaj gönderemezsiniz.',
      userVolume: 'Kullanıcı Sesi',
      mute: 'Sessize Al',
      unmute: 'Sesi Aç',
      leaveCall: 'Aramadan Ayrıl',
      reactionLimitTitle: 'Tepki Sınırına Ulaşıldı',
      reactionLimitDesc: 'Mesaj başına en fazla 9 farklı tepki ekleyebilirsiniz.',
      voiceAndVideo: 'Giriş/Çıkış',
      inputDevice: 'Giriş Cihazı',
      outputDevice: 'Çıkış Cihazı',
      inputVolume: 'Giriş Sesi',
      outputVolume: 'Çıkış Sesi',
      noDevice: 'Cihaz yok',
      testMic: 'Mikrofonu Test Et',
      stopTest: 'Testi Durdur',
      notifications: 'Bildirimler',
      updateNotifications: 'Güncelleme Bildirimleri',
      updateNotificationsDesc: 'Yeni güncellemeler için bir gösterge göster.',
      featureUnderConstructionTitle: 'Özellik Yapım Aşamasında',
      featureUnderConstructionDesc: "Bu özellik şu anda geliştirilmektedir ve yakında kullanıma sunulacaktır.",
      loginTitle: 'Giriş Yap',
      loginDescription: 'Hesabınıza giriş yapmak için e-postanızı girin',
      emailLabel: 'E-posta',
      passwordLabel: 'Şifre',
      forgotPassword: 'Şifrenizi mi unuttunuz?',
      loginButton: 'Giriş Yap',
      loginWithGoogle: 'Google ile Giriş Yap',
      noAccount: 'Hesabınız yok mu?',
      signUpLink: 'Kaydol',
      registerTitle: 'Kaydol',
      registerDescription: 'Bir hesap oluşturmak için bilgilerinizi girin',
      firstNameLabel: 'Ad',
      lastNameLabel: 'Soyad',
      createAccountButton: 'Hesap Oluştur',
      signUpWithGoogle: 'Google ile Kaydol',
      haveAccount: 'Zaten bir hesabınız var mı?',
      signInLink: 'Giriş yap',
      tagline: 'Güvenli İletişim, Basitleştirilmiş',
      footerTagline: 'COMS — Dünya Çapında İletişim, Güvenlikle Güçlendirilmiş',
    },
  };
