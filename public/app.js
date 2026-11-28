const artHosts = new Set(['image.api.playstation.com', 'psnobj.prod.dl.playstation.net']);
const supportsSiblingIndex = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' &&
  CSS.supports('animation-delay', 'calc(sibling-index() * 0.1s)');
const supportedTitleIdPattern = /^(?:CUSA|PPSA)\d{5}_\d{2}$/;
const themeStorageKey = 'playtime-color-scheme';
const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
const systemColorScheme = window.matchMedia('(prefers-color-scheme: dark)');
const localeByLanguage = {
  en: 'en-US', tr: 'tr-TR', de: 'de-DE', fr: 'fr-FR', ja: 'ja-JP',
  es: 'es-ES', zh: 'zh-CN', pt: 'pt-BR', it: 'it-IT', ko: 'ko-KR',
};
const translations = {
  en: {
    previousGame: 'Previous game', nextGame: 'Next game', featuredPosition: 'Game {index} of {total}: {title}',
    skipToContent: 'Skip to content', brandHome: 'PlayStation Playtime home', language: 'Language',
    themeDark: 'Dark mode', themeLight: 'Light mode', switchToDark: 'Switch to dark mode', switchToLight: 'Switch to light mode',
    exitApp: 'Exit app', notConnected: 'Not connected', connectedPsn: 'Connected to PSN',
    welcomeTitleFirst: 'Your time,', welcomeTitleSecond: 'game by game.',
    welcomeLead: 'A clear view of the games you play, how long you have spent with them, and when you last played.',
    connectStepsLabel: 'How to connect', signInTitle: 'Sign in with Sony',
    signInCopy: "Use your usual browser session. Your PlayStation password and one-time code stay on Sony's site.",
    signInLink: 'Open PlayStation sign-in', tokenTitle: 'Copy your session token',
    tokenCopy: "In the same browser session, open Sony's NPSSO page and copy the 64-character value it returns.",
    tokenLink: "Open Sony's NPSSO page", loadHistoryTitle: 'Load your play history',
    loadHistoryCopy: 'Paste that token into the form. It goes to this app on your computer, is exchanged with Sony over HTTPS, and is cleared from the field.',
    connectAccount: 'Connect your account', connectIntro: 'PlayStation Playtime does not ask for your email, password, or one-time code.',
    noScript: 'JavaScript must be enabled to connect securely to the local app.', npssoLabel: 'NPSSO session token',
    npssoTitle: "Enter the 64-character NPSSO value returned by Sony's page.",
    npssoHelp: '64 characters. Pasting is enabled; the field clears as soon as you connect.',
    connectButton: 'Connect and load playtime', privacyWarning: 'NPSSO is a password-equivalent.',
    privacyDetails: 'This page sends it to the app over 127.0.0.1; the app exchanges it with Sony over HTTPS. The token and PSN session credentials are never saved to files or browser storage. Session tokens stay in Node memory until Disconnect or Exit. Only the theme preference is saved in this browser.',
    libraryTitle: 'Your play history', connectedAs: 'Connected as', accountActions: 'Account actions',
    refreshGames: 'Refresh games', disconnect: 'Disconnect', disconnectExit: 'Disconnect and exit',
    accuracyNote: 'Time and trophy data come from Sony. Privacy settings, trophy syncing, and Sony-side tracking can leave entries missing or inaccurate.',
    summaryLabel: 'Play history summary', totalPlaytime: 'Total playtime', gamesPlayed: 'Games played',
    latestActivity: 'Latest activity', lastRefreshed: 'Last refreshed', mostPlayed: 'Most played',
    topFive: 'Top five by Sony-reported time', topGamesEmpty: 'Playtime will appear here after Sony returns your game history.',
    gameLibrary: 'Game library', libraryIntro: 'Search or filter the list, then select a game row to view its trophies.', filterLibrary: 'Filter game library',
    searchGames: 'Search games', searchPlaceholder: 'Search by title', platform: 'Platform',
    allPlatforms: 'All platforms', unknown: 'Unknown', resultsNotLoaded: 'No library loaded yet.',
    tableCaption: 'Games, Sony-reported playtime, and trophies', coverArt: 'Cover art', gameTitle: 'Game title',
    trophies: 'Trophies', trophyLoading: 'Loading…', trophyUnavailable: 'Unavailable', trophyError: 'Error',
    trophySummaryError: 'Some trophy totals could not be loaded.', retryTrophyTotals: 'Retry trophy totals',
    viewTrophyDetails: 'View trophies for {title}', closeTrophyDetails: 'Close trophy details', close: 'Close',
    trophyFilters: 'Filter trophies', allTrophies: 'All', earnedTrophiesLabel: 'Earned', lockedTrophiesLabel: 'Locked',
    revealHiddenTrophies: 'Reveal hidden trophies', hideHiddenTrophies: 'Hide hidden trophies',
    trophyCompletion: 'Trophy completion', trophyProgress: 'Trophy progress', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: 'Loading trophy details…', trophyDetailsError: 'Trophy details could not be loaded. Try again.',
    trophyNoDetails: 'No trophy details are available for this game.', noTrophiesForFilter: 'No trophies match this filter.',
    hiddenTrophyName: 'Hidden trophy', hiddenTrophyDescription: 'Details are hidden to avoid spoilers.',
    earnedLabel: 'Earned', lockedLabel: 'Locked', unlockedAt: 'Earned {date}',
    bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum',
    firstPlayed: 'First played', lastPlayed: 'Last played', noResults: 'No games match those filters.',
    footerNote: 'Unofficial personal dashboard · Not affiliated with Sony Interactive Entertainment',
    playstationAccount: 'PlayStation account', notReported: 'Not reported', notYet: 'Not yet',
    showingOne: 'Showing {visible} game.', showingMany: 'Showing {visible} games.',
    showingSome: 'Showing {visible} of {total} games.', resultCount: '{visible} of {total} games',
    sortStatus: 'Sorted by {label}, {direction}.', ascending: 'ascending', descending: 'descending',
    noGamesReturned: 'PlayStation did not return any played games for this account.',
    connectLoading: 'Connecting to PlayStation and loading your game history…',
    refreshLoading: 'Refreshing your PlayStation game history…',
    connectedEmpty: 'Connected. PlayStation did not return any played games for this account.',
    connectedLoaded: 'Connected. Loaded {count} {gamesWord}.', gameWord: 'game', gamesWord: 'games',
    refreshSuccess: 'Updated from PlayStation. {count} {gamesWord} loaded.',
    disconnectLoading: 'Clearing the in-memory PlayStation session…',
    disconnectedSuccess: 'Disconnected. Your in-memory session has been cleared.',
    exitLoading: 'Clearing the session and closing PlayStation Playtime…',
    exitSuccess: 'The local app has closed. You can close this browser tab.',
    restoreUnavailable: 'The local app service is unavailable. Close this tab and launch PlayStation Playtime again.',
    restoreGamesFailure: 'Could not load games for the current PlayStation session. Connect again or exit the app.',
    invalidAuth: 'That NPSSO token is invalid or expired. Sign in again and copy a fresh token.',
    privacyRestricted: 'PlayStation privacy settings prevent access to your played games.',
    rateLimited: 'PlayStation is limiting requests right now. Wait a moment, then try again.',
    networkError: 'PlayStation could not be reached or returned an unexpected response. Try again.',
    badRequest: 'The request could not be understood. Check the token and try again.',
    forbiddenRequest: 'This request did not come from the local PlayStation Playtime app.',
    requestTooLarge: 'The submitted request is too large.', notFound: 'That local app route is not available.',
    minutesUnit: 'min', hoursUnit: 'hr', lessThanMinute: '< 1 min', zeroMinutes: '0 min',
  },
  tr: {
    previousGame: 'Önceki oyun', nextGame: 'Sonraki oyun', featuredPosition: 'Oyun {index} / {total}: {title}',
    skipToContent: 'İçeriğe geç', brandHome: 'PlayStation Playtime ana sayfa', language: 'Dil',
    themeDark: 'Koyu tema', themeLight: 'Açık tema', switchToDark: 'Koyu temaya geç', switchToLight: 'Açık temaya geç',
    exitApp: 'Uygulamadan çık', notConnected: 'Bağlı değil', connectedPsn: 'PSN bağlantısı kuruldu',
    welcomeTitleFirst: 'Her oyunda', welcomeTitleSecond: 'geçen süreniz.',
    welcomeLead: 'Oynadığınız oyunları, onlara ayırdığınız süreyi ve en son ne zaman oynadığınızı kolayca görün.',
    connectStepsLabel: 'Nasıl bağlanılır?', signInTitle: "Sony'de oturum açın",
    signInCopy: 'Kullandığınız tarayıcı oturumunu açın. PlayStation parolanız ve tek kullanımlık kodunuz Sony sitesinde kalır.',
    signInLink: 'PlayStation oturum açma sayfasını aç', tokenTitle: 'Oturum anahtarınızı kopyalayın',
    tokenCopy: "Aynı tarayıcı oturumunda Sony'nin NPSSO sayfasını açın ve dönen 64 karakterlik değeri kopyalayın.",
    tokenLink: "Sony'nin NPSSO sayfasını aç", loadHistoryTitle: 'Oyun geçmişinizi yükleyin',
    loadHistoryCopy: 'Anahtarı forma yapıştırın. Bilgisayarınızdaki bu uygulamaya gönderilir, Sony ile HTTPS üzerinden değiştirilir ve alandan silinir.',
    connectAccount: 'Hesabınızı bağlayın', connectIntro: 'PlayStation Playtime e-posta adresinizi, parolanızı veya tek kullanımlık kodunuzu istemez.',
    noScript: 'Yerel uygulamaya güvenli biçimde bağlanmak için JavaScript etkin olmalıdır.', npssoLabel: 'NPSSO oturum anahtarı',
    npssoTitle: "Sony sayfasında gösterilen 64 karakterlik NPSSO değerini girin.",
    npssoHelp: '64 karakter. Yapıştırabilirsiniz; bağlanınca alan temizlenir.',
    connectButton: 'Bağlan ve oyun süresini yükle', privacyWarning: 'NPSSO, parola kadar hassas bir oturum anahtarıdır.',
    privacyDetails: 'Bu sayfa anahtarı 127.0.0.1 üzerinden bilgisayarınızdaki uygulamaya iletir; uygulama anahtarı Sony\'ye HTTPS üzerinden gönderip oturum bilgilerini alır. NPSSO ve PSN oturum bilgileri dosyalara veya tarayıcı depolamasına kaydedilmez. Oturum belirteçleri Bağlantıyı Kes veya Çıkış\'ı seçene kadar Node belleğinde kalır. Bu tarayıcıda yalnızca tema tercihi saklanır.',
    libraryTitle: 'Oyun geçmişiniz', connectedAs: 'Bağlı hesap:', accountActions: 'Hesap işlemleri',
    refreshGames: 'Oyunları yenile', disconnect: 'Bağlantıyı kes', disconnectExit: 'Bağlantıyı kes ve çık',
    accuracyNote: 'Süre ve kupa verileri Sony tarafından sağlanır. Gizlilik ayarları, kupa eşitlemesi veya Sony tarafındaki izleme nedeniyle bazı kayıtlar eksik ya da hatalı olabilir.',
    summaryLabel: 'Oyun geçmişi özeti', totalPlaytime: 'Toplam oyun süresi', gamesPlayed: 'Oynanan oyun sayısı',
    latestActivity: 'Son etkinlik', lastRefreshed: 'Son yenileme', mostPlayed: 'En çok oynananlar',
    topFive: 'Sony verilerine göre en uzun süre oynadığınız ilk beş', topGamesEmpty: 'Sony oyun geçmişinizi döndürdüğünde süreler burada görünür.',
    gameLibrary: 'Oyun kütüphanesi', libraryIntro: 'Arayın veya listeyi filtreleyin; kupa ayrıntılarını görmek için bir oyun satırını seçin.', filterLibrary: 'Oyun kütüphanesini filtrele',
    searchGames: 'Oyun ara', searchPlaceholder: 'Oyuna göre ara', platform: 'Platform',
    allPlatforms: 'Tüm platformlar', unknown: 'Bilinmiyor', resultsNotLoaded: 'Henüz oyun kütüphanesi yüklenmedi.',
    tableCaption: 'Oyunlar, Sony tarafından bildirilen süre ve kupalar', coverArt: 'Kapak görseli', gameTitle: 'Oyun adı',
    trophies: 'Kupalar', trophyLoading: 'Yükleniyor…', trophyUnavailable: 'Kullanılamıyor', trophyError: 'Hata',
    trophySummaryError: 'Bazı kupa toplamları yüklenemedi.', retryTrophyTotals: 'Kupa toplamlarını yeniden dene',
    viewTrophyDetails: '{title} kupalarını görüntüle', closeTrophyDetails: 'Kupa ayrıntılarını kapat', close: 'Kapat',
    trophyFilters: 'Kupaları filtrele', allTrophies: 'Tümü', earnedTrophiesLabel: 'Kazanılan', lockedTrophiesLabel: 'Kilitli',
    revealHiddenTrophies: 'Gizli kupaları göster', hideHiddenTrophies: 'Gizli kupaları sakla',
    trophyCompletion: 'Kupa tamamlama', trophyProgress: 'Kupa ilerlemesi', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: 'Kupa ayrıntıları yükleniyor…', trophyDetailsError: 'Kupa ayrıntıları yüklenemedi. Yeniden deneyin.',
    trophyNoDetails: 'Bu oyun için kupa ayrıntısı bulunmuyor.', noTrophiesForFilter: 'Bu filtreyle eşleşen kupa yok.',
    hiddenTrophyName: 'Gizli kupa', hiddenTrophyDescription: 'Spoiler olmaması için ayrıntılar gizlendi.',
    earnedLabel: 'Kazanıldı', lockedLabel: 'Kilitli', unlockedAt: '{date} tarihinde kazanıldı',
    bronze: 'Bronz', silver: 'Gümüş', gold: 'Altın', platinum: 'Platin',
    firstPlayed: 'İlk oynanma', lastPlayed: 'Son oynanma', noResults: 'Bu filtrelerle eşleşen oyun yok.',
    footerNote: 'Bağımsız kişisel pano · Sony Interactive Entertainment ile bağlantılı değildir',
    playstationAccount: 'PlayStation hesabı', notReported: 'Bildirilmedi', notYet: 'Henüz yok',
    showingOne: '{visible} oyun gösteriliyor.', showingMany: '{visible} oyun gösteriliyor.',
    showingSome: 'Toplam {total} oyundan {visible} tanesi gösteriliyor.', resultCount: '{total} oyundan {visible} tanesi',
    sortStatus: '{label}, {direction} sırada gösteriliyor.', ascending: 'artan', descending: 'azalan',
    noGamesReturned: 'PlayStation bu hesap için oynanmış oyun bilgisi döndürmedi.',
    connectLoading: 'PlayStation bağlantısı kuruluyor ve oyun geçmişiniz yükleniyor…',
    refreshLoading: 'PlayStation oyun geçmişiniz yenileniyor…',
    connectedEmpty: 'Bağlandı. PlayStation bu hesap için oynanmış oyun bilgisi döndürmedi.',
    connectedLoaded: 'Bağlandı. {count} {gamesWord} yüklendi.', gameWord: 'oyun', gamesWord: 'oyun',
    refreshSuccess: 'PlayStation verileri güncellendi. {count} {gamesWord} yüklendi.',
    disconnectLoading: 'Bellekteki PlayStation oturumu temizleniyor…',
    disconnectedSuccess: 'Bağlantı kesildi. Bellekteki oturum temizlendi.',
    exitLoading: 'Oturum temizleniyor ve PlayStation Playtime kapatılıyor…',
    exitSuccess: 'Yerel uygulama kapandı. Bu tarayıcı sekmesini kapatabilirsiniz.',
    restoreUnavailable: 'Yerel uygulama hizmetine ulaşılamıyor. Bu sekmeyi kapatıp PlayStation Playtime’ı yeniden başlatın.',
    restoreGamesFailure: 'Mevcut PlayStation oturumunun oyunları yüklenemedi. Yeniden bağlanın veya uygulamadan çıkın.',
    invalidAuth: 'NPSSO anahtarı geçersiz veya süresi dolmuş. Yeniden oturum açıp yeni bir anahtar kopyalayın.',
    privacyRestricted: 'PlayStation gizlilik ayarları oynadığınız oyunlara erişimi engelliyor.',
    rateLimited: 'PlayStation şu anda istekleri sınırlıyor. Biraz bekleyip yeniden deneyin.',
    networkError: 'PlayStation’a ulaşılamadı veya beklenmeyen bir yanıt alındı. Yeniden deneyin.',
    badRequest: 'İstek anlaşılamadı. Anahtarı kontrol edip yeniden deneyin.',
    forbiddenRequest: 'Bu istek yerel PlayStation Playtime uygulamasından gelmedi.',
    requestTooLarge: 'Gönderilen istek çok büyük.', notFound: 'Bu yerel uygulama yolu kullanılamıyor.',
    minutesUnit: 'dk', hoursUnit: 'sa', lessThanMinute: '< 1 dk', zeroMinutes: '0 dk',
  },
  de: {
    previousGame: 'Vorheriges Spiel', nextGame: 'Nächstes Spiel', featuredPosition: 'Spiel {index} von {total}: {title}',
    skipToContent: 'Zum Inhalt springen', brandHome: 'PlayStation Playtime – Startseite', language: 'Sprache',
    themeDark: 'Dunkles Design', themeLight: 'Helles Design', switchToDark: 'Zum dunklen Design wechseln', switchToLight: 'Zum hellen Design wechseln',
    exitApp: 'App beenden', notConnected: 'Nicht verbunden', connectedPsn: 'Mit PSN verbunden',
    welcomeTitleFirst: 'Deine Spielzeit,', welcomeTitleSecond: 'Spiel für Spiel.',
    welcomeLead: 'Sieh auf einen Blick, welche Spiele du spielst, wie viel Zeit du damit verbringst und wann du zuletzt gespielt hast.',
    connectStepsLabel: 'So stellst du die Verbindung her', signInTitle: 'Bei Sony anmelden',
    signInCopy: 'Melde dich in deinem gewohnten Browser an. Dein PlayStation-Passwort und Einmalcode bleiben auf der Sony-Website.',
    signInLink: 'PlayStation-Anmeldung öffnen', tokenTitle: 'Sitzungstoken kopieren',
    tokenCopy: 'Öffne im selben Browser die NPSSO-Seite von Sony und kopiere den dort angezeigten 64-stelligen Wert.',
    tokenLink: 'NPSSO-Seite von Sony öffnen', loadHistoryTitle: 'Spielverlauf laden',
    loadHistoryCopy: 'Füge das Token in das Formular ein. Es wird an diese App auf deinem Computer gesendet, über HTTPS mit Sony ausgetauscht und anschließend aus dem Feld gelöscht.',
    connectAccount: 'Konto verbinden', connectIntro: 'PlayStation Playtime fragt nicht nach deiner E-Mail-Adresse, deinem Passwort oder einem Einmalcode.',
    noScript: 'JavaScript muss aktiviert sein, damit die lokale App eine sichere Verbindung herstellen kann.', npssoLabel: 'NPSSO-Sitzungstoken',
    npssoTitle: 'Gib den 64-stelligen NPSSO-Wert von Sonys Seite ein.',
    npssoHelp: '64 Zeichen. Einfügen ist möglich; beim Verbinden wird das Feld geleert.',
    connectButton: 'Verbinden und Spielzeit laden', privacyWarning: 'NPSSO ist einem Passwort gleichzusetzen.',
    privacyDetails: 'Diese Seite sendet das Token über 127.0.0.1 an die App; die App tauscht es über HTTPS mit Sony aus. Token und PSN-Sitzungsdaten werden weder in Dateien noch im Browser gespeichert. Sitzungstoken bleiben bis zum Trennen oder Beenden im Node-Arbeitsspeicher. In diesem Browser wird nur die Designeinstellung gespeichert.',
    libraryTitle: 'Dein Spielverlauf', connectedAs: 'Verbunden als', accountActions: 'Kontoaktionen',
    refreshGames: 'Spiele aktualisieren', disconnect: 'Trennen', disconnectExit: 'Trennen und beenden',
    accuracyNote: 'Spielzeit und Trophäendaten stammen von Sony. Datenschutzeinstellungen, die Trophäensynchronisierung und die Sony-seitige Erfassung können zu fehlenden oder ungenauen Einträgen führen.',
    summaryLabel: 'Zusammenfassung des Spielverlaufs', totalPlaytime: 'Gesamte Spielzeit', gamesPlayed: 'Gespielte Titel',
    latestActivity: 'Letzte Aktivität', lastRefreshed: 'Zuletzt aktualisiert', mostPlayed: 'Am häufigsten gespielt',
    topFive: 'Top fünf nach von Sony gemeldeter Spielzeit', topGamesEmpty: 'Hier erscheint Spielzeit, sobald Sony deinen Spielverlauf zurückgibt.',
    gameLibrary: 'Spielebibliothek', libraryIntro: 'Durchsuche oder filtere die Liste und wähle ein Spiel aus, um seine Trophäen anzusehen.', filterLibrary: 'Spielebibliothek filtern',
    searchGames: 'Spiele suchen', searchPlaceholder: 'Nach Titel suchen', platform: 'Plattform',
    allPlatforms: 'Alle Plattformen', unknown: 'Unbekannt', resultsNotLoaded: 'Noch keine Spielebibliothek geladen.',
    tableCaption: 'Spiele, von Sony gemeldete Spielzeit und Trophäen', coverArt: 'Cover', gameTitle: 'Spieltitel',
    trophies: 'Trophäen', trophyLoading: 'Wird geladen…', trophyUnavailable: 'Nicht verfügbar', trophyError: 'Fehler',
    trophySummaryError: 'Einige Trophäensummen konnten nicht geladen werden.', retryTrophyTotals: 'Trophäensummen erneut laden',
    viewTrophyDetails: 'Trophäen für {title} anzeigen', closeTrophyDetails: 'Trophäendetails schließen', close: 'Schließen',
    trophyFilters: 'Trophäen filtern', allTrophies: 'Alle', earnedTrophiesLabel: 'Erhalten', lockedTrophiesLabel: 'Nicht erhalten',
    revealHiddenTrophies: 'Verborgene Trophäen anzeigen', hideHiddenTrophies: 'Verborgene Trophäen ausblenden',
    trophyCompletion: 'Trophäenfortschritt', trophyProgress: 'Trophäenfortschritt', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: 'Trophäendetails werden geladen…', trophyDetailsError: 'Trophäendetails konnten nicht geladen werden. Bitte versuche es erneut.',
    trophyNoDetails: 'Für dieses Spiel sind keine Trophäendetails verfügbar.', noTrophiesForFilter: 'Keine Trophäen entsprechen diesem Filter.',
    hiddenTrophyName: 'Verborgene Trophäe', hiddenTrophyDescription: 'Die Details sind zum Schutz vor Spoilern verborgen.',
    earnedLabel: 'Erhalten', lockedLabel: 'Nicht erhalten', unlockedAt: 'Am {date} erhalten',
    bronze: 'Bronze', silver: 'Silber', gold: 'Gold', platinum: 'Platin',
    firstPlayed: 'Zuerst gespielt', lastPlayed: 'Zuletzt gespielt', noResults: 'Keine Spiele entsprechen diesen Filtern.',
    footerNote: 'Inoffizielles persönliches Dashboard · Nicht mit Sony Interactive Entertainment verbunden',
    playstationAccount: 'PlayStation-Konto', notReported: 'Nicht gemeldet', notYet: 'Noch nicht',
    showingOne: '{visible} Spiel wird angezeigt.', showingMany: '{visible} Spiele werden angezeigt.',
    showingSome: '{visible} von {total} Spielen werden angezeigt.', resultCount: '{visible} von {total} Spielen',
    sortStatus: 'Sortiert nach {label}, {direction}.', ascending: 'aufsteigend', descending: 'absteigend',
    noGamesReturned: 'PlayStation hat für dieses Konto keine gespielten Titel zurückgegeben.',
    connectLoading: 'Verbindung zu PlayStation wird hergestellt und dein Spielverlauf geladen…',
    refreshLoading: 'Dein PlayStation-Spielverlauf wird aktualisiert…',
    connectedEmpty: 'Verbunden. PlayStation hat für dieses Konto keine gespielten Titel zurückgegeben.',
    connectedLoaded: 'Ladevorgang abgeschlossen: {count} {gamesWord}.', gameWord: 'Spiel', gamesWord: 'Spiele',
    refreshSuccess: 'Von PlayStation aktualisiert. {count} {gamesWord}.',
    disconnectLoading: 'PlayStation-Sitzung im Arbeitsspeicher wird gelöscht…',
    disconnectedSuccess: 'Verbindung getrennt. Die Sitzung im Arbeitsspeicher wurde gelöscht.',
    exitLoading: 'Sitzung wird gelöscht und PlayStation Playtime beendet…',
    exitSuccess: 'Die lokale App wurde geschlossen. Du kannst diesen Browser-Tab schließen.',
    restoreUnavailable: 'Der lokale App-Dienst ist nicht erreichbar. Schließe diesen Tab und starte PlayStation Playtime erneut.',
    restoreGamesFailure: 'Spiele für die aktuelle PlayStation-Sitzung konnten nicht geladen werden. Verbinde dich erneut oder beende die App.',
    invalidAuth: 'Dieses NPSSO-Token ist ungültig oder abgelaufen. Melde dich erneut an und kopiere ein neues Token.',
    privacyRestricted: 'Die PlayStation-Datenschutzeinstellungen verhindern den Zugriff auf deine gespielten Titel.',
    rateLimited: 'PlayStation begrenzt gerade die Anfragen. Warte kurz und versuche es erneut.',
    networkError: 'PlayStation konnte nicht erreicht werden oder hat eine unerwartete Antwort gesendet. Bitte versuche es erneut.',
    badRequest: 'Die Anfrage konnte nicht verarbeitet werden. Prüfe das Token und versuche es erneut.',
    forbiddenRequest: 'Diese Anfrage stammt nicht von der lokalen PlayStation-Playtime-App.',
    requestTooLarge: 'Die gesendete Anfrage ist zu groß.', notFound: 'Diese lokale App-Route ist nicht verfügbar.',
    minutesUnit: 'Min.', hoursUnit: 'Std.', lessThanMinute: '< 1 Min.', zeroMinutes: '0 Min.',
  },
  fr: {
    previousGame: 'Jeu précédent', nextGame: 'Jeu suivant', featuredPosition: 'Jeu {index} sur {total} : {title}',
    skipToContent: 'Aller au contenu', brandHome: 'Accueil PlayStation Playtime', language: 'Langue',
    themeDark: 'Mode sombre', themeLight: 'Mode clair', switchToDark: 'Passer au mode sombre', switchToLight: 'Passer au mode clair',
    exitApp: 'Quitter l’application', notConnected: 'Non connecté', connectedPsn: 'Connecté au PSN',
    welcomeTitleFirst: 'Votre temps de jeu,', welcomeTitleSecond: 'jeu après jeu.',
    welcomeLead: 'Découvrez les jeux auxquels vous jouez, le temps passé sur chacun et la date de votre dernière partie.',
    connectStepsLabel: 'Comment se connecter', signInTitle: 'Se connecter à Sony',
    signInCopy: 'Utilisez votre session de navigateur habituelle. Votre mot de passe PlayStation et votre code à usage unique restent sur le site de Sony.',
    signInLink: 'Ouvrir la connexion PlayStation', tokenTitle: 'Copier votre jeton de session',
    tokenCopy: 'Dans la même session de navigateur, ouvrez la page NPSSO de Sony et copiez la valeur de 64 caractères affichée.',
    tokenLink: 'Ouvrir la page NPSSO de Sony', loadHistoryTitle: 'Charger votre historique de jeu',
    loadHistoryCopy: 'Collez le jeton dans le formulaire. Il est envoyé à cette application sur votre ordinateur, échangé avec Sony via HTTPS, puis effacé du champ.',
    connectAccount: 'Connecter votre compte', connectIntro: 'PlayStation Playtime ne demande ni votre adresse e-mail, ni votre mot de passe, ni votre code à usage unique.',
    noScript: 'JavaScript doit être activé pour se connecter de façon sécurisée à l’application locale.', npssoLabel: 'Jeton de session NPSSO',
    npssoTitle: 'Saisissez la valeur NPSSO de 64 caractères renvoyée par la page de Sony.',
    npssoHelp: '64 caractères. Le collage est autorisé ; le champ est effacé dès la connexion.',
    connectButton: 'Connecter et charger le temps de jeu', privacyWarning: 'Le NPSSO équivaut à un mot de passe.',
    privacyDetails: 'Cette page l’envoie à l’application via 127.0.0.1 ; l’application l’échange avec Sony via HTTPS. Le jeton et les identifiants de session PSN ne sont jamais enregistrés dans des fichiers ou le stockage du navigateur. Les jetons de session restent en mémoire dans Node jusqu’à la déconnexion ou la fermeture. Seul le thème est enregistré dans ce navigateur.',
    libraryTitle: 'Votre historique de jeu', connectedAs: 'Connecté en tant que', accountActions: 'Actions du compte',
    refreshGames: 'Actualiser les jeux', disconnect: 'Déconnecter', disconnectExit: 'Déconnecter et quitter',
    accuracyNote: 'Les données de temps de jeu et de trophées proviennent de Sony. Les paramètres de confidentialité, la synchronisation des trophées et le suivi côté Sony peuvent rendre certaines données manquantes ou inexactes.',
    summaryLabel: 'Résumé de l’historique de jeu', totalPlaytime: 'Temps de jeu total', gamesPlayed: 'Jeux joués',
    latestActivity: 'Dernière activité', lastRefreshed: 'Dernière actualisation', mostPlayed: 'Jeux les plus joués',
    topFive: 'Top 5 selon le temps indiqué par Sony', topGamesEmpty: 'Le temps de jeu apparaîtra ici lorsque Sony renverra votre historique.',
    gameLibrary: 'Bibliothèque de jeux', libraryIntro: 'Recherchez ou filtrez la liste, puis sélectionnez un jeu pour consulter ses trophées.', filterLibrary: 'Filtrer la bibliothèque de jeux',
    searchGames: 'Rechercher des jeux', searchPlaceholder: 'Rechercher par titre', platform: 'Plateforme',
    allPlatforms: 'Toutes les plateformes', unknown: 'Inconnue', resultsNotLoaded: 'Aucune bibliothèque chargée pour le moment.',
    tableCaption: 'Jeux, temps indiqué par Sony et trophées', coverArt: 'Illustration', gameTitle: 'Titre du jeu',
    trophies: 'Trophées', trophyLoading: 'Chargement…', trophyUnavailable: 'Indisponible', trophyError: 'Erreur',
    trophySummaryError: 'Certains totaux de trophées n’ont pas pu être chargés.', retryTrophyTotals: 'Réessayer de charger les totaux',
    viewTrophyDetails: 'Voir les trophées de {title}', closeTrophyDetails: 'Fermer les détails des trophées', close: 'Fermer',
    trophyFilters: 'Filtrer les trophées', allTrophies: 'Tous', earnedTrophiesLabel: 'Obtenus', lockedTrophiesLabel: 'Non obtenus',
    revealHiddenTrophies: 'Révéler les trophées masqués', hideHiddenTrophies: 'Masquer les trophées masqués',
    trophyCompletion: 'Progression des trophées', trophyProgress: 'Progression des trophées', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: 'Chargement des détails des trophées…', trophyDetailsError: 'Impossible de charger les détails des trophées. Réessayez.',
    trophyNoDetails: 'Aucun détail de trophée n’est disponible pour ce jeu.', noTrophiesForFilter: 'Aucun trophée ne correspond à ce filtre.',
    hiddenTrophyName: 'Trophée masqué', hiddenTrophyDescription: 'Les détails sont masqués pour éviter les spoilers.',
    earnedLabel: 'Obtenu', lockedLabel: 'Non obtenu', unlockedAt: 'Obtenu le {date}',
    bronze: 'Bronze', silver: 'Argent', gold: 'Or', platinum: 'Platine',
    firstPlayed: 'Première partie', lastPlayed: 'Dernière partie', noResults: 'Aucun jeu ne correspond à ces filtres.',
    footerNote: 'Tableau de bord personnel non officiel · Non affilié à Sony Interactive Entertainment',
    playstationAccount: 'Compte PlayStation', notReported: 'Non indiqué', notYet: 'Pas encore',
    showingOne: '{visible} jeu affiché.', showingMany: '{visible} jeux affichés.',
    showingSome: '{visible} jeux sur {total} affichés.', resultCount: '{visible} sur {total} jeux',
    sortStatus: 'Trié par {label}, ordre {direction}.', ascending: 'croissant', descending: 'décroissant',
    noGamesReturned: 'PlayStation n’a renvoyé aucun jeu joué pour ce compte.',
    connectLoading: 'Connexion à PlayStation et chargement de votre historique de jeu…',
    refreshLoading: 'Actualisation de votre historique de jeu PlayStation…',
    connectedEmpty: 'Connecté. PlayStation n’a renvoyé aucun jeu joué pour ce compte.',
    connectedLoaded: 'Chargement terminé : {count} {gamesWord}.', gameWord: 'jeu', gamesWord: 'jeux',
    refreshSuccess: 'Données PlayStation mises à jour. {count} {gamesWord}.',
    disconnectLoading: 'Effacement de la session PlayStation en mémoire…',
    disconnectedSuccess: 'Déconnecté. La session en mémoire a été effacée.',
    exitLoading: 'Effacement de la session et fermeture de PlayStation Playtime…',
    exitSuccess: 'L’application locale est fermée. Vous pouvez fermer cet onglet.',
    restoreUnavailable: 'Le service de l’application locale est indisponible. Fermez cet onglet et relancez PlayStation Playtime.',
    restoreGamesFailure: 'Impossible de charger les jeux de la session PlayStation actuelle. Reconnectez-vous ou quittez l’application.',
    invalidAuth: 'Ce jeton NPSSO est invalide ou expiré. Reconnectez-vous et copiez un nouveau jeton.',
    privacyRestricted: 'Les paramètres de confidentialité PlayStation empêchent l’accès à vos jeux joués.',
    rateLimited: 'PlayStation limite les requêtes pour le moment. Attendez un instant, puis réessayez.',
    networkError: 'Impossible de joindre PlayStation ou la réponse reçue est inattendue. Réessayez.',
    badRequest: 'La requête n’a pas pu être traitée. Vérifiez le jeton et réessayez.',
    forbiddenRequest: 'Cette requête ne provient pas de l’application locale PlayStation Playtime.',
    requestTooLarge: 'La requête envoyée est trop volumineuse.', notFound: 'Cette route de l’application locale est indisponible.',
    minutesUnit: 'min', hoursUnit: 'h', lessThanMinute: '< 1 min', zeroMinutes: '0 min',
  },
  ja: {
    previousGame: '前のゲーム', nextGame: '次のゲーム', featuredPosition: '{total} 件中 {index} 件目：{title}',
    skipToContent: '本文へ移動', brandHome: 'PlayStation Playtime ホーム', language: '言語',
    themeDark: 'ダークモード', themeLight: 'ライトモード', switchToDark: 'ダークモードに切り替え', switchToLight: 'ライトモードに切り替え',
    exitApp: 'アプリを終了', notConnected: '未接続', connectedPsn: 'PSNに接続済み',
    welcomeTitleFirst: 'プレイ時間を、', welcomeTitleSecond: 'ゲームごとに。',
    welcomeLead: 'プレイしたゲーム、それぞれのプレイ時間、最後に遊んだ日をひと目で確認できます。',
    connectStepsLabel: '接続方法', signInTitle: 'Sonyにサインイン',
    signInCopy: 'いつものブラウザーでサインインしてください。PlayStationのパスワードとワンタイムコードはSonyのサイトから送信されません。',
    signInLink: 'PlayStationのサインインを開く', tokenTitle: 'セッショントークンをコピー',
    tokenCopy: '同じブラウザーセッションでSonyのNPSSOページを開き、表示された64文字の値をコピーしてください。',
    tokenLink: 'SonyのNPSSOページを開く', loadHistoryTitle: 'プレイ履歴を読み込む',
    loadHistoryCopy: 'トークンをフォームに貼り付けます。トークンはこのPC上のアプリに送信され、HTTPS経由でSonyと交換された後、入力欄から消去されます。',
    connectAccount: 'アカウントを接続', connectIntro: 'PlayStation Playtimeがメールアドレス、パスワード、ワンタイムコードを尋ねることはありません。',
    noScript: 'ローカルアプリに安全に接続するにはJavaScriptを有効にしてください。', npssoLabel: 'NPSSOセッショントークン',
    npssoTitle: 'Sonyのページに表示された64文字のNPSSO値を入力してください。',
    npssoHelp: '64文字です。貼り付けできます。接続すると入力欄はすぐに消去されます。',
    connectButton: '接続してプレイ時間を読み込む', privacyWarning: 'NPSSOはパスワードと同等の情報です。',
    privacyDetails: 'このページから127.0.0.1経由でアプリに送信され、アプリがHTTPS経由でSonyと交換します。トークンとPSNセッション情報はファイルやブラウザーの保存領域に保存されません。セッショントークンは切断または終了するまでNodeのメモリーに保持されます。このブラウザーに保存されるのはテーマ設定のみです。',
    libraryTitle: 'プレイ履歴', connectedAs: '接続中のアカウント', accountActions: 'アカウント操作',
    refreshGames: 'ゲームを更新', disconnect: '切断', disconnectExit: '切断して終了',
    accuracyNote: 'プレイ時間とトロフィーのデータはSonyから取得します。プライバシー設定、トロフィーの同期、Sony側の記録状況により、一部のデータが欠落または不正確になることがあります。',
    summaryLabel: 'プレイ履歴の概要', totalPlaytime: '合計プレイ時間', gamesPlayed: 'プレイしたゲーム',
    latestActivity: '最終プレイ日', lastRefreshed: '最終更新', mostPlayed: 'よく遊んだゲーム',
    topFive: 'Sonyが報告したプレイ時間の上位5件', topGamesEmpty: 'Sonyからプレイ履歴が取得されると、ここにプレイ時間が表示されます。',
    gameLibrary: 'ゲームライブラリー', libraryIntro: '一覧を検索または絞り込み、ゲームを選択するとトロフィーを確認できます。', filterLibrary: 'ゲームライブラリーを絞り込む',
    searchGames: 'ゲームを検索', searchPlaceholder: 'タイトルで検索', platform: 'プラットフォーム',
    allPlatforms: 'すべてのプラットフォーム', unknown: '不明', resultsNotLoaded: 'ゲームライブラリーはまだ読み込まれていません。',
    tableCaption: 'ゲーム、Sonyが報告したプレイ時間、トロフィー', coverArt: 'カバー画像', gameTitle: 'ゲームタイトル',
    trophies: 'トロフィー', trophyLoading: '読み込み中…', trophyUnavailable: '利用できません', trophyError: 'エラー',
    trophySummaryError: '一部のトロフィー合計を読み込めませんでした。', retryTrophyTotals: 'トロフィー合計を再試行',
    viewTrophyDetails: '{title}のトロフィーを表示', closeTrophyDetails: 'トロフィー詳細を閉じる', close: '閉じる',
    trophyFilters: 'トロフィーを絞り込む', allTrophies: 'すべて', earnedTrophiesLabel: '獲得済み', lockedTrophiesLabel: '未獲得',
    revealHiddenTrophies: '非公開トロフィーを表示', hideHiddenTrophies: '非公開トロフィーを隠す',
    trophyCompletion: 'トロフィー達成率', trophyProgress: 'トロフィーの進行状況', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: 'トロフィー詳細を読み込み中…', trophyDetailsError: 'トロフィー詳細を読み込めませんでした。もう一度お試しください。',
    trophyNoDetails: 'このゲームのトロフィー詳細はありません。', noTrophiesForFilter: 'この条件に一致するトロフィーはありません。',
    hiddenTrophyName: '非公開トロフィー', hiddenTrophyDescription: 'ネタバレを避けるため詳細を隠しています。',
    earnedLabel: '獲得済み', lockedLabel: '未獲得', unlockedAt: '{date}に獲得',
    bronze: 'ブロンズ', silver: 'シルバー', gold: 'ゴールド', platinum: 'プラチナ',
    firstPlayed: '初回プレイ', lastPlayed: '最終プレイ', noResults: '条件に一致するゲームはありません。',
    footerNote: '非公式の個人用ダッシュボード · Sony Interactive Entertainmentとは無関係です',
    playstationAccount: 'PlayStationアカウント', notReported: '未報告', notYet: 'まだありません',
    showingOne: '{visible}件のゲームを表示中。', showingMany: '{visible}件のゲームを表示中。',
    showingSome: '{total}件中{visible}件のゲームを表示中。', resultCount: '{total}件中{visible}件',
    sortStatus: '{label}で{direction}順に並べ替えました。', ascending: '昇順', descending: '降順',
    noGamesReturned: 'このアカウントのプレイ済みゲームはPlayStationから返されませんでした。',
    connectLoading: 'PlayStationに接続してプレイ履歴を読み込んでいます…',
    refreshLoading: 'PlayStationのプレイ履歴を更新しています…',
    connectedEmpty: '接続しました。このアカウントのプレイ済みゲームはPlayStationから返されませんでした。',
    connectedLoaded: '接続しました。{gamesWord}を{count}件読み込みました。', gameWord: 'ゲーム', gamesWord: 'ゲーム',
    refreshSuccess: 'PlayStationから更新しました。{gamesWord}を{count}件読み込みました。',
    disconnectLoading: 'メモリー上のPlayStationセッションを消去しています…',
    disconnectedSuccess: '切断しました。メモリー上のセッションを消去しました。',
    exitLoading: 'セッションを消去してPlayStation Playtimeを終了しています…',
    exitSuccess: 'ローカルアプリを終了しました。このブラウザータブを閉じてください。',
    restoreUnavailable: 'ローカルアプリのサービスを利用できません。このタブを閉じてPlayStation Playtimeを再起動してください。',
    restoreGamesFailure: '現在のPlayStationセッションからゲームを読み込めませんでした。再接続するか、アプリを終了してください。',
    invalidAuth: 'NPSSOトークンが無効か期限切れです。再度サインインして新しいトークンをコピーしてください。',
    privacyRestricted: 'PlayStationのプライバシー設定により、プレイしたゲームにアクセスできません。',
    rateLimited: 'PlayStationがリクエストを制限しています。少し待ってから再試行してください。',
    networkError: 'PlayStationに接続できないか、予期しない応答がありました。もう一度お試しください。',
    badRequest: 'リクエストを処理できませんでした。トークンを確認して再試行してください。',
    forbiddenRequest: 'このリクエストはローカルのPlayStation Playtimeアプリから送信されていません。',
    requestTooLarge: '送信されたリクエストが大きすぎます。', notFound: 'このローカルアプリのルートは利用できません。',
    minutesUnit: '分', hoursUnit: '時間', lessThanMinute: '1分未満', zeroMinutes: '0分',
  },
  es: {
    previousGame: 'Juego anterior', nextGame: 'Siguiente juego', featuredPosition: 'Juego {index} de {total}: {title}',
    skipToContent: 'Saltar al contenido', brandHome: 'Inicio de PlayStation Playtime', language: 'Idioma',
    themeDark: 'Modo oscuro', themeLight: 'Modo claro', switchToDark: 'Cambiar al modo oscuro', switchToLight: 'Cambiar al modo claro',
    exitApp: 'Salir de la aplicación', notConnected: 'Sin conexión', connectedPsn: 'Conectado a PSN',
    welcomeTitleFirst: 'Tu tiempo de juego,', welcomeTitleSecond: 'juego a juego.',
    welcomeLead: 'Consulta los juegos a los que juegas, cuánto tiempo llevas en cada uno y cuándo jugaste por última vez.',
    connectStepsLabel: 'Cómo conectarte', signInTitle: 'Inicia sesión en Sony',
    signInCopy: 'Usa tu sesión habitual del navegador. Tu contraseña de PlayStation y el código de un solo uso permanecen en el sitio de Sony.',
    signInLink: 'Abrir el inicio de sesión de PlayStation', tokenTitle: 'Copia el token de sesión',
    tokenCopy: 'En la misma sesión del navegador, abre la página NPSSO de Sony y copia el valor de 64 caracteres que muestra.',
    tokenLink: 'Abrir la página NPSSO de Sony', loadHistoryTitle: 'Carga tu historial de juego',
    loadHistoryCopy: 'Pega el token en el formulario. Se envía a esta aplicación en tu ordenador, se intercambia con Sony mediante HTTPS y se borra del campo.',
    connectAccount: 'Conecta tu cuenta', connectIntro: 'PlayStation Playtime no te pide el correo, la contraseña ni el código de un solo uso.',
    noScript: 'Debes activar JavaScript para conectarte de forma segura a la aplicación local.', npssoLabel: 'Token de sesión NPSSO',
    npssoTitle: 'Introduce el valor NPSSO de 64 caracteres que devuelve la página de Sony.',
    npssoHelp: '64 caracteres. Puedes pegarlo; el campo se borra al conectar.',
    connectButton: 'Conectar y cargar el tiempo de juego', privacyWarning: 'El NPSSO equivale a una contraseña.',
    privacyDetails: 'Esta página lo envía a la aplicación mediante 127.0.0.1; la aplicación lo intercambia con Sony mediante HTTPS. El token y las credenciales de sesión de PSN nunca se guardan en archivos ni en el almacenamiento del navegador. Los tokens de sesión permanecen en la memoria de Node hasta que desconectes o salgas. En este navegador solo se guarda la preferencia de tema.',
    libraryTitle: 'Tu historial de juego', connectedAs: 'Conectado como', accountActions: 'Acciones de la cuenta',
    refreshGames: 'Actualizar juegos', disconnect: 'Desconectar', disconnectExit: 'Desconectar y salir',
    accuracyNote: 'Sony proporciona los datos de tiempo y trofeos. La configuración de privacidad, la sincronización de trofeos y el seguimiento de Sony pueden dejar datos incompletos o inexactos.',
    summaryLabel: 'Resumen del historial de juego', totalPlaytime: 'Tiempo total de juego', gamesPlayed: 'Juegos jugados',
    latestActivity: 'Última actividad', lastRefreshed: 'Última actualización', mostPlayed: 'Más jugados',
    topFive: 'Los cinco primeros según el tiempo indicado por Sony', topGamesEmpty: 'El tiempo aparecerá aquí cuando Sony devuelva tu historial de juego.',
    gameLibrary: 'Biblioteca de juegos', libraryIntro: 'Busca o filtra la lista y selecciona un juego para ver sus trofeos.', filterLibrary: 'Filtrar biblioteca de juegos',
    searchGames: 'Buscar juegos', searchPlaceholder: 'Buscar por título', platform: 'Plataforma',
    allPlatforms: 'Todas las plataformas', unknown: 'Desconocida', resultsNotLoaded: 'Aún no se ha cargado ninguna biblioteca.',
    tableCaption: 'Juegos, tiempo indicado por Sony y trofeos', coverArt: 'Carátula', gameTitle: 'Título del juego',
    trophies: 'Trofeos', trophyLoading: 'Cargando…', trophyUnavailable: 'No disponible', trophyError: 'Error',
    trophySummaryError: 'No se pudieron cargar algunos totales de trofeos.', retryTrophyTotals: 'Reintentar totales de trofeos',
    viewTrophyDetails: 'Ver trofeos de {title}', closeTrophyDetails: 'Cerrar detalles de trofeos', close: 'Cerrar',
    trophyFilters: 'Filtrar trofeos', allTrophies: 'Todos', earnedTrophiesLabel: 'Conseguidos', lockedTrophiesLabel: 'Pendientes',
    revealHiddenTrophies: 'Mostrar trofeos ocultos', hideHiddenTrophies: 'Ocultar trofeos ocultos',
    trophyCompletion: 'Progreso de trofeos', trophyProgress: 'Progreso de trofeos', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: 'Cargando detalles de trofeos…', trophyDetailsError: 'No se pudieron cargar los detalles de trofeos. Inténtalo de nuevo.',
    trophyNoDetails: 'No hay detalles de trofeos disponibles para este juego.', noTrophiesForFilter: 'No hay trofeos que coincidan con este filtro.',
    hiddenTrophyName: 'Trofeo oculto', hiddenTrophyDescription: 'Los detalles están ocultos para evitar spoilers.',
    earnedLabel: 'Conseguido', lockedLabel: 'Pendiente', unlockedAt: 'Conseguido el {date}',
    bronze: 'Bronce', silver: 'Plata', gold: 'Oro', platinum: 'Platino',
    firstPlayed: 'Primera partida', lastPlayed: 'Última partida', noResults: 'Ningún juego coincide con esos filtros.',
    footerNote: 'Panel personal no oficial · No afiliado a Sony Interactive Entertainment',
    playstationAccount: 'Cuenta de PlayStation', notReported: 'Sin datos', notYet: 'Todavía no',
    showingOne: 'Se muestra {visible} juego.', showingMany: 'Se muestran {visible} juegos.',
    showingSome: 'Se muestran {visible} de {total} juegos.', resultCount: '{visible} de {total} juegos',
    sortStatus: 'Ordenado por {label}, {direction}.', ascending: 'ascendente', descending: 'descendente',
    noGamesReturned: 'PlayStation no devolvió juegos jugados para esta cuenta.',
    connectLoading: 'Conectando con PlayStation y cargando tu historial de juego…',
    refreshLoading: 'Actualizando tu historial de juego de PlayStation…',
    connectedEmpty: 'Conectado. PlayStation no devolvió juegos jugados para esta cuenta.',
    connectedLoaded: 'Carga completada: {count} {gamesWord}.', gameWord: 'juego', gamesWord: 'juegos',
    refreshSuccess: 'Actualizado desde PlayStation. Total: {count} {gamesWord}.',
    disconnectLoading: 'Borrando la sesión de PlayStation de la memoria…',
    disconnectedSuccess: 'Desconectado. Se ha borrado la sesión de la memoria.',
    exitLoading: 'Borrando la sesión y cerrando PlayStation Playtime…',
    exitSuccess: 'La aplicación local se ha cerrado. Ya puedes cerrar esta pestaña.',
    restoreUnavailable: 'El servicio de la aplicación local no está disponible. Cierra esta pestaña y vuelve a iniciar PlayStation Playtime.',
    restoreGamesFailure: 'No se pudieron cargar los juegos de la sesión actual de PlayStation. Vuelve a conectar o sal de la aplicación.',
    invalidAuth: 'El token NPSSO no es válido o ha caducado. Inicia sesión de nuevo y copia un token actualizado.',
    privacyRestricted: 'La configuración de privacidad de PlayStation impide acceder a tus juegos.',
    rateLimited: 'PlayStation está limitando las solicitudes. Espera un momento e inténtalo de nuevo.',
    networkError: 'No se pudo conectar con PlayStation o se recibió una respuesta inesperada. Inténtalo de nuevo.',
    badRequest: 'No se pudo procesar la solicitud. Comprueba el token e inténtalo de nuevo.',
    forbiddenRequest: 'Esta solicitud no procede de la aplicación local PlayStation Playtime.',
    requestTooLarge: 'La solicitud enviada es demasiado grande.', notFound: 'Esta ruta de la aplicación local no está disponible.',
    minutesUnit: 'min', hoursUnit: 'h', lessThanMinute: '< 1 min', zeroMinutes: '0 min',
  },
  zh: {
    previousGame: '上一款游戏', nextGame: '下一款游戏', featuredPosition: '第 {index} 款，共 {total} 款：{title}',
    skipToContent: '跳转到正文', brandHome: 'PlayStation Playtime 首页', language: '语言',
    themeDark: '深色模式', themeLight: '浅色模式', switchToDark: '切换到深色模式', switchToLight: '切换到浅色模式',
    exitApp: '退出应用', notConnected: '未连接', connectedPsn: '已连接 PSN',
    welcomeTitleFirst: '逐个游戏，', welcomeTitleSecond: '查看游玩时间。',
    welcomeLead: '清楚查看你玩过哪些游戏、每款游戏花了多少时间，以及上次游玩的日期。',
    connectStepsLabel: '如何连接', signInTitle: '登录 Sony',
    signInCopy: '使用你常用的浏览器会话。PlayStation 密码和一次性验证码会保留在 Sony 网站。',
    signInLink: '打开 PlayStation 登录页面', tokenTitle: '复制会话令牌',
    tokenCopy: '在同一浏览器会话中打开 Sony 的 NPSSO 页面，并复制页面返回的 64 位字符。',
    tokenLink: '打开 Sony 的 NPSSO 页面', loadHistoryTitle: '加载游玩记录',
    loadHistoryCopy: '将令牌粘贴到表单中。它会发送到电脑上的本地应用，通过 HTTPS 与 Sony 交换，然后从输入框中清除。',
    connectAccount: '连接账户', connectIntro: 'PlayStation Playtime 不会询问你的邮箱、密码或一次性验证码。',
    noScript: '请启用 JavaScript，以便安全连接到本地应用。', npssoLabel: 'NPSSO 会话令牌',
    npssoTitle: '输入 Sony 页面返回的 64 位 NPSSO 值。',
    npssoHelp: '共 64 个字符。可以粘贴；连接后输入框会立即清空。',
    connectButton: '连接并加载游玩时间', privacyWarning: 'NPSSO 与密码具有同等敏感性。',
    privacyDetails: '此页面通过 127.0.0.1 将令牌发送给本地应用；应用通过 HTTPS 与 Sony 交换令牌。令牌和 PSN 会话凭据不会保存到文件或浏览器存储中。会话令牌会留在 Node 内存中，直到断开连接或退出。此浏览器仅保存主题偏好。',
    libraryTitle: '游玩记录', connectedAs: '当前账户', accountActions: '账户操作',
    refreshGames: '刷新游戏', disconnect: '断开连接', disconnectExit: '断开并退出',
    accuracyNote: '游玩时间和奖杯数据由 Sony 提供。隐私设置、奖杯同步和 Sony 端的记录可能导致数据缺失或不准确。',
    summaryLabel: '游玩记录摘要', totalPlaytime: '总游玩时间', gamesPlayed: '已玩游戏',
    latestActivity: '最近活动', lastRefreshed: '上次刷新', mostPlayed: '游玩最多',
    topFive: '按 Sony 报告的时间排列前五款游戏', topGamesEmpty: 'Sony 返回游玩记录后，相关时间会显示在此处。',
    gameLibrary: '游戏库', libraryIntro: '搜索或筛选列表，然后选择游戏行查看奖杯。', filterLibrary: '筛选游戏库',
    searchGames: '搜索游戏', searchPlaceholder: '按名称搜索', platform: '平台',
    allPlatforms: '所有平台', unknown: '未知', resultsNotLoaded: '尚未加载游戏库。',
    tableCaption: '游戏、Sony 报告的游玩时间和奖杯', coverArt: '封面', gameTitle: '游戏名称',
    trophies: '奖杯', trophyLoading: '正在加载…', trophyUnavailable: '不可用', trophyError: '错误',
    trophySummaryError: '部分奖杯总数无法加载。', retryTrophyTotals: '重试加载奖杯总数',
    viewTrophyDetails: '查看《{title}》的奖杯', closeTrophyDetails: '关闭奖杯详情', close: '关闭',
    trophyFilters: '筛选奖杯', allTrophies: '全部', earnedTrophiesLabel: '已获得', lockedTrophiesLabel: '未获得',
    revealHiddenTrophies: '显示隐藏奖杯', hideHiddenTrophies: '隐藏隐藏奖杯',
    trophyCompletion: '奖杯完成度', trophyProgress: '奖杯进度', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: '正在加载奖杯详情…', trophyDetailsError: '无法加载奖杯详情，请重试。',
    trophyNoDetails: '此游戏没有可用的奖杯详情。', noTrophiesForFilter: '没有符合此筛选条件的奖杯。',
    hiddenTrophyName: '隐藏奖杯', hiddenTrophyDescription: '为避免剧透，详情已隐藏。',
    earnedLabel: '已获得', lockedLabel: '未获得', unlockedAt: '于 {date} 获得',
    bronze: '铜', silver: '银', gold: '金', platinum: '白金',
    firstPlayed: '首次游玩', lastPlayed: '最近游玩', noResults: '没有符合这些筛选条件的游戏。',
    footerNote: '非官方个人仪表板 · 与 Sony Interactive Entertainment 无关联',
    playstationAccount: 'PlayStation 账户', notReported: '未报告', notYet: '尚无',
    showingOne: '正在显示 {visible} 款游戏。', showingMany: '正在显示 {visible} 款游戏。',
    showingSome: '正在显示 {total} 款游戏中的 {visible} 款。', resultCount: '共 {total} 款，显示 {visible} 款',
    sortStatus: '已按 {label}{direction}排序。', ascending: '升序', descending: '降序',
    noGamesReturned: 'PlayStation 未返回此账户的已玩游戏。',
    connectLoading: '正在连接 PlayStation 并加载游玩记录…',
    refreshLoading: '正在刷新 PlayStation 游玩记录…',
    connectedEmpty: '已连接。PlayStation 未返回此账户的已玩游戏。',
    connectedLoaded: '已连接。已加载 {count} 款{gamesWord}。', gameWord: '游戏', gamesWord: '游戏',
    refreshSuccess: '已从 PlayStation 更新。已加载 {count} 款{gamesWord}。',
    disconnectLoading: '正在清除内存中的 PlayStation 会话…',
    disconnectedSuccess: '已断开连接。内存中的会话已清除。',
    exitLoading: '正在清除会话并关闭 PlayStation Playtime…',
    exitSuccess: '本地应用已关闭。你可以关闭此浏览器标签页。',
    restoreUnavailable: '本地应用服务不可用。请关闭此标签页并重新启动 PlayStation Playtime。',
    restoreGamesFailure: '无法加载当前 PlayStation 会话的游戏。请重新连接或退出应用。',
    invalidAuth: 'NPSSO 令牌无效或已过期。请重新登录并复制新的令牌。',
    privacyRestricted: 'PlayStation 隐私设置阻止访问已玩游戏。',
    rateLimited: 'PlayStation 当前正在限制请求。请稍后重试。',
    networkError: '无法连接 PlayStation 或收到意外响应。请重试。',
    badRequest: '无法处理此请求。请检查令牌后重试。',
    forbiddenRequest: '此请求不是来自本地 PlayStation Playtime 应用。',
    requestTooLarge: '提交的请求过大。', notFound: '此本地应用路由不可用。',
    minutesUnit: '分钟', hoursUnit: '小时', lessThanMinute: '不到 1 分钟', zeroMinutes: '0 分钟',
  },
  pt: {
    previousGame: 'Jogo anterior', nextGame: 'Próximo jogo', featuredPosition: 'Jogo {index} de {total}: {title}',
    skipToContent: 'Ir para o conteúdo', brandHome: 'Início do PlayStation Playtime', language: 'Idioma',
    themeDark: 'Modo escuro', themeLight: 'Modo claro', switchToDark: 'Mudar para o modo escuro', switchToLight: 'Mudar para o modo claro',
    exitApp: 'Sair do aplicativo', notConnected: 'Desconectado', connectedPsn: 'Conectado à PSN',
    welcomeTitleFirst: 'Seu tempo de jogo,', welcomeTitleSecond: 'jogo por jogo.',
    welcomeLead: 'Veja os jogos que você joga, quanto tempo passou em cada um e quando jogou pela última vez.',
    connectStepsLabel: 'Como conectar', signInTitle: 'Entrar na Sony',
    signInCopy: 'Use sua sessão habitual do navegador. Sua senha da PlayStation e o código de uso único ficam no site da Sony.',
    signInLink: 'Abrir o acesso da PlayStation', tokenTitle: 'Copiar o token da sessão',
    tokenCopy: 'Na mesma sessão do navegador, abra a página NPSSO da Sony e copie o valor de 64 caracteres exibido.',
    tokenLink: 'Abrir a página NPSSO da Sony', loadHistoryTitle: 'Carregar seu histórico de jogos',
    loadHistoryCopy: 'Cole o token no formulário. Ele é enviado ao aplicativo no seu computador, trocado com a Sony por HTTPS e removido do campo.',
    connectAccount: 'Conectar sua conta', connectIntro: 'O PlayStation Playtime não pede seu e-mail, senha nem código de uso único.',
    noScript: 'O JavaScript precisa estar ativado para conectar com segurança ao aplicativo local.', npssoLabel: 'Token de sessão NPSSO',
    npssoTitle: 'Digite o valor NPSSO de 64 caracteres retornado pela página da Sony.',
    npssoHelp: '64 caracteres. Você pode colar; o campo é limpo assim que conectar.',
    connectButton: 'Conectar e carregar o tempo de jogo', privacyWarning: 'O NPSSO equivale a uma senha.',
    privacyDetails: 'Esta página envia o token ao aplicativo por 127.0.0.1; o aplicativo o troca com a Sony por HTTPS. O token e as credenciais da sessão PSN nunca são salvos em arquivos nem no armazenamento do navegador. Os tokens de sessão ficam na memória do Node até desconectar ou sair. Somente a preferência de tema é salva neste navegador.',
    libraryTitle: 'Seu histórico de jogos', connectedAs: 'Conectado como', accountActions: 'Ações da conta',
    refreshGames: 'Atualizar jogos', disconnect: 'Desconectar', disconnectExit: 'Desconectar e sair',
    accuracyNote: 'Os dados de tempo e troféus vêm da Sony. Configurações de privacidade, sincronização de troféus e registros da Sony podem deixar informações ausentes ou imprecisas.',
    summaryLabel: 'Resumo do histórico de jogos', totalPlaytime: 'Tempo total de jogo', gamesPlayed: 'Jogos jogados',
    latestActivity: 'Atividade mais recente', lastRefreshed: 'Última atualização', mostPlayed: 'Mais jogados',
    topFive: 'Cinco primeiros pelo tempo informado pela Sony', topGamesEmpty: 'O tempo de jogo aparecerá aqui quando a Sony retornar seu histórico.',
    gameLibrary: 'Biblioteca de jogos', libraryIntro: 'Pesquise ou filtre a lista e selecione um jogo para ver seus troféus.', filterLibrary: 'Filtrar biblioteca de jogos',
    searchGames: 'Pesquisar jogos', searchPlaceholder: 'Pesquisar pelo título', platform: 'Plataforma',
    allPlatforms: 'Todas as plataformas', unknown: 'Desconhecida', resultsNotLoaded: 'Nenhuma biblioteca carregada ainda.',
    tableCaption: 'Jogos, tempo informado pela Sony e troféus', coverArt: 'Capa', gameTitle: 'Título do jogo',
    trophies: 'Troféus', trophyLoading: 'Carregando…', trophyUnavailable: 'Indisponível', trophyError: 'Erro',
    trophySummaryError: 'Não foi possível carregar alguns totais de troféus.', retryTrophyTotals: 'Tentar carregar os totais novamente',
    viewTrophyDetails: 'Ver troféus de {title}', closeTrophyDetails: 'Fechar detalhes dos troféus', close: 'Fechar',
    trophyFilters: 'Filtrar troféus', allTrophies: 'Todos', earnedTrophiesLabel: 'Conquistados', lockedTrophiesLabel: 'Pendentes',
    revealHiddenTrophies: 'Revelar troféus ocultos', hideHiddenTrophies: 'Ocultar troféus ocultos',
    trophyCompletion: 'Conclusão dos troféus', trophyProgress: 'Progresso dos troféus', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: 'Carregando detalhes dos troféus…', trophyDetailsError: 'Não foi possível carregar os detalhes dos troféus. Tente novamente.',
    trophyNoDetails: 'Não há detalhes de troféus disponíveis para este jogo.', noTrophiesForFilter: 'Nenhum troféu corresponde a este filtro.',
    hiddenTrophyName: 'Troféu oculto', hiddenTrophyDescription: 'Os detalhes estão ocultos para evitar spoilers.',
    earnedLabel: 'Conquistado', lockedLabel: 'Pendente', unlockedAt: 'Conquistado em {date}',
    bronze: 'Bronze', silver: 'Prata', gold: 'Ouro', platinum: 'Platina',
    firstPlayed: 'Primeira vez jogado', lastPlayed: 'Última vez jogado', noResults: 'Nenhum jogo corresponde a esses filtros.',
    footerNote: 'Painel pessoal não oficial · Não afiliado à Sony Interactive Entertainment',
    playstationAccount: 'Conta PlayStation', notReported: 'Não informado', notYet: 'Ainda não',
    showingOne: 'Exibindo {visible} jogo.', showingMany: 'Exibindo {visible} jogos.',
    showingSome: 'Exibindo {visible} de {total} jogos.', resultCount: '{visible} de {total} jogos',
    sortStatus: 'Ordenado por {label}, ordem {direction}.', ascending: 'crescente', descending: 'decrescente',
    noGamesReturned: 'A PlayStation não retornou jogos jogados para esta conta.',
    connectLoading: 'Conectando à PlayStation e carregando seu histórico de jogos…',
    refreshLoading: 'Atualizando seu histórico de jogos da PlayStation…',
    connectedEmpty: 'Conectado. A PlayStation não retornou jogos jogados para esta conta.',
    connectedLoaded: 'Carregamento concluído: {count} {gamesWord}.', gameWord: 'jogo', gamesWord: 'jogos',
    refreshSuccess: 'Atualizado pela PlayStation. Total: {count} {gamesWord}.',
    disconnectLoading: 'Limpando a sessão da PlayStation na memória…',
    disconnectedSuccess: 'Desconectado. A sessão na memória foi limpa.',
    exitLoading: 'Limpando a sessão e fechando o PlayStation Playtime…',
    exitSuccess: 'O aplicativo local foi fechado. Você pode fechar esta aba do navegador.',
    restoreUnavailable: 'O serviço do aplicativo local está indisponível. Feche esta aba e inicie o PlayStation Playtime novamente.',
    restoreGamesFailure: 'Não foi possível carregar os jogos da sessão atual da PlayStation. Conecte-se novamente ou saia do aplicativo.',
    invalidAuth: 'Este token NPSSO é inválido ou expirou. Entre novamente e copie um token novo.',
    privacyRestricted: 'As configurações de privacidade da PlayStation impedem o acesso aos seus jogos.',
    rateLimited: 'A PlayStation está limitando as solicitações agora. Aguarde um pouco e tente novamente.',
    networkError: 'Não foi possível acessar a PlayStation ou a resposta foi inesperada. Tente novamente.',
    badRequest: 'Não foi possível entender a solicitação. Confira o token e tente novamente.',
    forbiddenRequest: 'Esta solicitação não veio do aplicativo local PlayStation Playtime.',
    requestTooLarge: 'A solicitação enviada é grande demais.', notFound: 'Esta rota do aplicativo local não está disponível.',
    minutesUnit: 'min', hoursUnit: 'h', lessThanMinute: '< 1 min', zeroMinutes: '0 min',
  },
  it: {
    previousGame: 'Gioco precedente', nextGame: 'Gioco successivo', featuredPosition: 'Gioco {index} di {total}: {title}',
    skipToContent: 'Vai al contenuto', brandHome: 'Home di PlayStation Playtime', language: 'Lingua',
    themeDark: 'Modalità scura', themeLight: 'Modalità chiara', switchToDark: 'Passa alla modalità scura', switchToLight: 'Passa alla modalità chiara',
    exitApp: 'Esci dall’app', notConnected: 'Non connesso', connectedPsn: 'Connesso a PSN',
    welcomeTitleFirst: 'Il tuo tempo,', welcomeTitleSecond: 'gioco per gioco.',
    welcomeLead: 'Scopri a quali giochi giochi, quanto tempo hai dedicato a ciascuno e quando hai giocato l’ultima volta.',
    connectStepsLabel: 'Come connetterti', signInTitle: 'Accedi a Sony',
    signInCopy: 'Usa la sessione abituale del browser. La password PlayStation e il codice monouso restano sul sito Sony.',
    signInLink: 'Apri l’accesso PlayStation', tokenTitle: 'Copia il token di sessione',
    tokenCopy: 'Nella stessa sessione del browser, apri la pagina NPSSO di Sony e copia il valore di 64 caratteri visualizzato.',
    tokenLink: 'Apri la pagina NPSSO di Sony', loadHistoryTitle: 'Carica la cronologia di gioco',
    loadHistoryCopy: 'Incolla il token nel modulo. Viene inviato all’app sul tuo computer, scambiato con Sony tramite HTTPS e poi rimosso dal campo.',
    connectAccount: 'Collega il tuo account', connectIntro: 'PlayStation Playtime non chiede il tuo indirizzo e-mail, la password o il codice monouso.',
    noScript: 'Per collegarti in modo sicuro all’app locale, JavaScript deve essere attivo.', npssoLabel: 'Token di sessione NPSSO',
    npssoTitle: 'Inserisci il valore NPSSO di 64 caratteri restituito dalla pagina Sony.',
    npssoHelp: '64 caratteri. Puoi incollarlo; il campo viene svuotato appena ti connetti.',
    connectButton: 'Connetti e carica il tempo di gioco', privacyWarning: 'NPSSO equivale a una password.',
    privacyDetails: 'Questa pagina lo invia all’app tramite 127.0.0.1; l’app lo scambia con Sony tramite HTTPS. Il token e le credenziali della sessione PSN non vengono mai salvati in file o nella memoria del browser. I token di sessione restano nella memoria di Node fino alla disconnessione o all’uscita. In questo browser viene salvata solo la preferenza del tema.',
    libraryTitle: 'La tua cronologia di gioco', connectedAs: 'Connesso come', accountActions: 'Azioni account',
    refreshGames: 'Aggiorna giochi', disconnect: 'Disconnetti', disconnectExit: 'Disconnetti ed esci',
    accuracyNote: 'I dati relativi al tempo di gioco e ai trofei provengono da Sony. Le impostazioni della privacy, la sincronizzazione dei trofei e il monitoraggio di Sony possono rendere i dati incompleti o imprecisi.',
    summaryLabel: 'Riepilogo della cronologia di gioco', totalPlaytime: 'Tempo di gioco totale', gamesPlayed: 'Giochi giocati',
    latestActivity: 'Attività più recente', lastRefreshed: 'Ultimo aggiornamento', mostPlayed: 'Più giocati',
    topFive: 'I primi cinque per tempo dichiarato da Sony', topGamesEmpty: 'Il tempo di gioco apparirà qui quando Sony restituirà la tua cronologia.',
    gameLibrary: 'Libreria giochi', libraryIntro: 'Cerca o filtra l’elenco, poi seleziona un gioco per vedere i trofei.', filterLibrary: 'Filtra la libreria giochi',
    searchGames: 'Cerca giochi', searchPlaceholder: 'Cerca per titolo', platform: 'Piattaforma',
    allPlatforms: 'Tutte le piattaforme', unknown: 'Sconosciuta', resultsNotLoaded: 'Nessuna libreria caricata.',
    tableCaption: 'Giochi, tempo dichiarato da Sony e trofei', coverArt: 'Copertina', gameTitle: 'Titolo del gioco',
    trophies: 'Trofei', trophyLoading: 'Caricamento…', trophyUnavailable: 'Non disponibile', trophyError: 'Errore',
    trophySummaryError: 'Impossibile caricare alcuni totali dei trofei.', retryTrophyTotals: 'Riprova a caricare i totali',
    viewTrophyDetails: 'Visualizza i trofei di {title}', closeTrophyDetails: 'Chiudi i dettagli dei trofei', close: 'Chiudi',
    trophyFilters: 'Filtra trofei', allTrophies: 'Tutti', earnedTrophiesLabel: 'Ottenuti', lockedTrophiesLabel: 'Da ottenere',
    revealHiddenTrophies: 'Mostra i trofei nascosti', hideHiddenTrophies: 'Nascondi i trofei nascosti',
    trophyCompletion: 'Completamento trofei', trophyProgress: 'Progressi dei trofei', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: 'Caricamento dettagli dei trofei…', trophyDetailsError: 'Impossibile caricare i dettagli dei trofei. Riprova.',
    trophyNoDetails: 'Non sono disponibili dettagli sui trofei per questo gioco.', noTrophiesForFilter: 'Nessun trofeo corrisponde a questo filtro.',
    hiddenTrophyName: 'Trofeo nascosto', hiddenTrophyDescription: 'I dettagli sono nascosti per evitare spoiler.',
    earnedLabel: 'Ottenuto', lockedLabel: 'Da ottenere', unlockedAt: 'Ottenuto il {date}',
    bronze: 'Bronzo', silver: 'Argento', gold: 'Oro', platinum: 'Platino',
    firstPlayed: 'Prima partita', lastPlayed: 'Ultima partita', noResults: 'Nessun gioco corrisponde a questi filtri.',
    footerNote: 'Dashboard personale non ufficiale · Non affiliata a Sony Interactive Entertainment',
    playstationAccount: 'Account PlayStation', notReported: 'Non segnalato', notYet: 'Non ancora',
    showingOne: 'Visualizzazione di {visible} gioco.', showingMany: 'Visualizzazione di {visible} giochi.',
    showingSome: 'Visualizzazione di {visible} giochi su {total}.', resultCount: '{visible} su {total} giochi',
    sortStatus: 'Ordinato per {label}, ordine {direction}.', ascending: 'crescente', descending: 'decrescente',
    noGamesReturned: 'PlayStation non ha restituito giochi giocati per questo account.',
    connectLoading: 'Connessione a PlayStation e caricamento della cronologia di gioco…',
    refreshLoading: 'Aggiornamento della cronologia di gioco PlayStation…',
    connectedEmpty: 'Connesso. PlayStation non ha restituito giochi giocati per questo account.',
    connectedLoaded: 'Caricamento completato: {count} {gamesWord}.', gameWord: 'gioco', gamesWord: 'giochi',
    refreshSuccess: 'Aggiornato da PlayStation. Totale: {count} {gamesWord}.',
    disconnectLoading: 'Eliminazione della sessione PlayStation dalla memoria…',
    disconnectedSuccess: 'Disconnesso. La sessione in memoria è stata eliminata.',
    exitLoading: 'Eliminazione della sessione e chiusura di PlayStation Playtime…',
    exitSuccess: 'L’app locale è stata chiusa. Puoi chiudere questa scheda del browser.',
    restoreUnavailable: 'Il servizio dell’app locale non è disponibile. Chiudi questa scheda e riavvia PlayStation Playtime.',
    restoreGamesFailure: 'Impossibile caricare i giochi della sessione PlayStation attuale. Riconnettiti o esci dall’app.',
    invalidAuth: 'Questo token NPSSO non è valido o è scaduto. Accedi di nuovo e copia un nuovo token.',
    privacyRestricted: 'Le impostazioni della privacy PlayStation impediscono l’accesso ai giochi giocati.',
    rateLimited: 'PlayStation sta limitando le richieste. Attendi un momento e riprova.',
    networkError: 'Impossibile raggiungere PlayStation o risposta inattesa. Riprova.',
    badRequest: 'Impossibile elaborare la richiesta. Controlla il token e riprova.',
    forbiddenRequest: 'Questa richiesta non proviene dall’app locale PlayStation Playtime.',
    requestTooLarge: 'La richiesta inviata è troppo grande.', notFound: 'Questa route dell’app locale non è disponibile.',
    minutesUnit: 'min', hoursUnit: 'ore', lessThanMinute: '< 1 min', zeroMinutes: '0 min',
  },
  ko: {
    previousGame: '이전 게임', nextGame: '다음 게임', featuredPosition: '{total}개 중 {index}번째 게임: {title}',
    skipToContent: '본문으로 건너뛰기', brandHome: 'PlayStation Playtime 홈', language: '언어',
    themeDark: '다크 모드', themeLight: '라이트 모드', switchToDark: '다크 모드로 전환', switchToLight: '라이트 모드로 전환',
    exitApp: '앱 종료', notConnected: '연결되지 않음', connectedPsn: 'PSN에 연결됨',
    welcomeTitleFirst: '게임마다 확인하는', welcomeTitleSecond: '나의 플레이 시간.',
    welcomeLead: '플레이한 게임과 각 게임의 플레이 시간, 마지막으로 플레이한 날짜를 한눈에 확인하세요.',
    connectStepsLabel: '연결 방법', signInTitle: 'Sony에 로그인',
    signInCopy: '평소 사용하는 브라우저 세션을 이용하세요. PlayStation 비밀번호와 일회용 코드는 Sony 사이트에만 입력합니다.',
    signInLink: 'PlayStation 로그인 열기', tokenTitle: '세션 토큰 복사',
    tokenCopy: '같은 브라우저 세션에서 Sony NPSSO 페이지를 열고 표시된 64자 값을 복사하세요.',
    tokenLink: 'Sony NPSSO 페이지 열기', loadHistoryTitle: '플레이 기록 불러오기',
    loadHistoryCopy: '입력란에 토큰을 붙여 넣으세요. 토큰은 이 PC의 앱으로 전송되어 HTTPS로 Sony와 교환된 뒤 입력란에서 지워집니다.',
    connectAccount: '계정 연결', connectIntro: 'PlayStation Playtime은 이메일, 비밀번호 또는 일회용 코드를 요청하지 않습니다.',
    noScript: '로컬 앱에 안전하게 연결하려면 JavaScript를 사용 설정해야 합니다.', npssoLabel: 'NPSSO 세션 토큰',
    npssoTitle: 'Sony 페이지에서 받은 64자 NPSSO 값을 입력하세요.',
    npssoHelp: '64자입니다. 붙여 넣을 수 있으며 연결을 누르면 입력란이 바로 지워집니다.',
    connectButton: '연결하고 플레이 시간 불러오기', privacyWarning: 'NPSSO는 비밀번호와 같은 중요한 정보입니다.',
    privacyDetails: '이 페이지는 127.0.0.1을 통해 토큰을 앱에 보내며, 앱은 HTTPS로 Sony와 토큰을 교환합니다. 토큰과 PSN 세션 정보는 파일이나 브라우저 저장소에 저장되지 않습니다. 세션 토큰은 연결 해제 또는 종료 전까지 Node 메모리에만 유지됩니다. 이 브라우저에는 테마 설정만 저장됩니다.',
    libraryTitle: '플레이 기록', connectedAs: '연결된 계정', accountActions: '계정 작업',
    refreshGames: '게임 새로고침', disconnect: '연결 해제', disconnectExit: '연결 해제 후 종료',
    accuracyNote: '플레이 시간과 트로피 데이터는 Sony에서 제공됩니다. 개인정보 설정, 트로피 동기화, Sony 측 기록 상태에 따라 데이터가 누락되거나 정확하지 않을 수 있습니다.',
    summaryLabel: '플레이 기록 요약', totalPlaytime: '총 플레이 시간', gamesPlayed: '플레이한 게임',
    latestActivity: '최근 활동', lastRefreshed: '마지막 새로고침', mostPlayed: '가장 많이 플레이한 게임',
    topFive: 'Sony가 보고한 시간 기준 상위 5개', topGamesEmpty: 'Sony에서 플레이 기록을 가져오면 여기에 시간이 표시됩니다.',
    gameLibrary: '게임 라이브러리', libraryIntro: '목록을 검색하거나 필터링하고 게임을 선택해 트로피를 확인하세요.', filterLibrary: '게임 라이브러리 필터',
    searchGames: '게임 검색', searchPlaceholder: '제목으로 검색', platform: '플랫폼',
    allPlatforms: '모든 플랫폼', unknown: '알 수 없음', resultsNotLoaded: '게임 라이브러리가 아직 로드되지 않았습니다.',
    tableCaption: '게임, Sony가 보고한 플레이 시간 및 트로피', coverArt: '커버 이미지', gameTitle: '게임 제목',
    trophies: '트로피', trophyLoading: '불러오는 중…', trophyUnavailable: '사용할 수 없음', trophyError: '오류',
    trophySummaryError: '일부 트로피 합계를 불러오지 못했습니다.', retryTrophyTotals: '트로피 합계 다시 시도',
    viewTrophyDetails: '{title} 트로피 보기', closeTrophyDetails: '트로피 상세 정보 닫기', close: '닫기',
    trophyFilters: '트로피 필터', allTrophies: '전체', earnedTrophiesLabel: '획득함', lockedTrophiesLabel: '미획득',
    revealHiddenTrophies: '숨겨진 트로피 표시', hideHiddenTrophies: '숨겨진 트로피 숨기기',
    trophyCompletion: '트로피 달성도', trophyProgress: '트로피 진행 상황', trophyCount: '{earned} / {total}',
    trophyDetailsLoading: '트로피 상세 정보를 불러오는 중…', trophyDetailsError: '트로피 상세 정보를 불러오지 못했습니다. 다시 시도하세요.',
    trophyNoDetails: '이 게임의 트로피 상세 정보가 없습니다.', noTrophiesForFilter: '이 필터와 일치하는 트로피가 없습니다.',
    hiddenTrophyName: '숨겨진 트로피', hiddenTrophyDescription: '스포일러 방지를 위해 상세 정보를 숨겼습니다.',
    earnedLabel: '획득함', lockedLabel: '미획득', unlockedAt: '{date} 획득',
    bronze: '브론즈', silver: '실버', gold: '골드', platinum: '플래티넘',
    firstPlayed: '처음 플레이', lastPlayed: '마지막 플레이', noResults: '이 필터와 일치하는 게임이 없습니다.',
    footerNote: '비공식 개인 대시보드 · Sony Interactive Entertainment와 무관합니다',
    playstationAccount: 'PlayStation 계정', notReported: '보고되지 않음', notYet: '아직 없음',
    showingOne: '게임 {visible}개 표시 중.', showingMany: '게임 {visible}개 표시 중.',
    showingSome: '전체 {total}개 중 {visible}개 표시 중.', resultCount: '전체 {total}개 중 {visible}개',
    sortStatus: '{label} 기준 {direction} 정렬.', ascending: '오름차순', descending: '내림차순',
    noGamesReturned: 'PlayStation에서 이 계정의 플레이한 게임을 반환하지 않았습니다.',
    connectLoading: 'PlayStation에 연결하고 플레이 기록을 불러오는 중…',
    refreshLoading: 'PlayStation 플레이 기록을 새로고침하는 중…',
    connectedEmpty: '연결되었습니다. PlayStation에서 이 계정의 플레이한 게임을 반환하지 않았습니다.',
    connectedLoaded: '연결되었습니다. {gamesWord} {count}개를 불러왔습니다.', gameWord: '게임', gamesWord: '게임',
    refreshSuccess: 'PlayStation에서 업데이트했습니다. {gamesWord} {count}개를 불러왔습니다.',
    disconnectLoading: '메모리에 있는 PlayStation 세션을 지우는 중…',
    disconnectedSuccess: '연결이 해제되었습니다. 메모리에 있던 세션을 지웠습니다.',
    exitLoading: '세션을 지우고 PlayStation Playtime을 종료하는 중…',
    exitSuccess: '로컬 앱이 종료되었습니다. 이 브라우저 탭을 닫아도 됩니다.',
    restoreUnavailable: '로컬 앱 서비스를 사용할 수 없습니다. 이 탭을 닫고 PlayStation Playtime을 다시 실행하세요.',
    restoreGamesFailure: '현재 PlayStation 세션의 게임을 불러오지 못했습니다. 다시 연결하거나 앱을 종료하세요.',
    invalidAuth: 'NPSSO 토큰이 잘못되었거나 만료되었습니다. 다시 로그인해 새 토큰을 복사하세요.',
    privacyRestricted: 'PlayStation 개인정보 설정으로 인해 플레이한 게임에 접근할 수 없습니다.',
    rateLimited: 'PlayStation에서 요청을 제한하고 있습니다. 잠시 후 다시 시도하세요.',
    networkError: 'PlayStation에 연결할 수 없거나 예상하지 못한 응답을 받았습니다. 다시 시도하세요.',
    badRequest: '요청을 처리할 수 없습니다. 토큰을 확인하고 다시 시도하세요.',
    forbiddenRequest: '이 요청은 로컬 PlayStation Playtime 앱에서 보낸 것이 아닙니다.',
    requestTooLarge: '전송한 요청이 너무 큽니다.', notFound: '이 로컬 앱 경로를 사용할 수 없습니다.',
    minutesUnit: '분', hoursUnit: '시간', lessThanMinute: '1분 미만', zeroMinutes: '0분',
  },
};

const apiMessageKeys = {
  INVALID_AUTH: 'invalidAuth', PRIVACY_RESTRICTED: 'privacyRestricted', RATE_LIMITED: 'rateLimited',
  NETWORK_ERROR: 'networkError', TROPHY_UNAVAILABLE: 'trophyUnavailable', BAD_REQUEST: 'badRequest', FORBIDDEN_HOST: 'forbiddenRequest',
  FORBIDDEN_ORIGIN: 'forbiddenRequest', REQUEST_TOO_LARGE: 'requestTooLarge', NOT_FOUND: 'notFound',
};

const state = {
  language: 'en',
  connected: false,
  busy: false,
  games: [],
  rows: [],
  trophySummaries: new Map(),
  trophyLoading: false,
  selectedGame: null,
  trophyDetails: null,
  trophyDetailCache: new Map(),
  trophyDetailRequest: null,
  trophyDetailError: null,
  trophyFilter: 'all',
  revealHiddenTrophies: false,
  trophyObserver: null,
  sortKey: 'durationSeconds',
  sortDirection: 'descending',
  lastUpdated: null,
  onlineId: null,
  liveMessage: null,
  featuredGames: [],
  featuredIndex: 0,
};

function getLocale() {
  return localeByLanguage[state.language] ?? localeByLanguage.en;
}

function t(key, values = {}) {
  const message = translations[state.language]?.[key] ?? translations.en[key] ?? key;
  return message.replace(/\{([a-zA-Z]+)\}/g, (_, name) => {
    const value = values[name] ?? (values[`${name}Key`] ? t(values[`${name}Key`]) : undefined);
    return typeof value === 'number' ? new Intl.NumberFormat(getLocale()).format(value) : String(value ?? '');
  });
}

let collator = new Intl.Collator(getLocale(), { numeric: true, sensitivity: 'base' });

const el = {
  liveStatus: document.querySelector('#live-status'),
  connectionIndicator: document.querySelector('#connection-indicator'),
  connectionLabel: document.querySelector('#connection-label'),
  themeToggle: document.querySelector('#theme-toggle'),
  themeLabel: document.querySelector('#theme-label'),
  themeIconMoon: document.querySelector('#theme-icon-moon'),
  themeIconSun: document.querySelector('#theme-icon-sun'),
  languageSelect: document.querySelector('#language-select'),
  headerExit: document.querySelector('#header-exit'),
  welcome: document.querySelector('#welcome'),
  welcomeExit: document.querySelector('#welcome-exit'),
  connectForm: document.querySelector('#connect-form'),
  npsso: document.querySelector('#npsso'),
  connectButton: document.querySelector('#connect-button'),
  dashboard: document.querySelector('#dashboard'),
  onlineId: document.querySelector('#online-id'),
  refreshButton: document.querySelector('#refresh-button'),
  disconnectButton: document.querySelector('#disconnect-button'),
  exitButton: document.querySelector('#exit-button'),
  totalPlaytime: document.querySelector('#total-playtime'),
  gameCount: document.querySelector('#game-count'),
  latestActivity: document.querySelector('#latest-activity'),
  lastRefreshed: document.querySelector('#last-refreshed'),
  topGames: document.querySelector('#top-games'),
  topGamesEmpty: document.querySelector('#top-games-empty'),
  featuredCarousel: document.querySelector('#featured-carousel'),
  featuredControls: document.querySelector('#featured-controls'),
  featuredPrevious: document.querySelector('#featured-prev'),
  featuredNext: document.querySelector('#featured-next'),
  featuredIndex: document.querySelector('#featured-index'),
  featuredStatus: document.querySelector('#featured-status'),
  featuredGame: document.querySelector('#featured-game'),
  featuredArt: document.querySelector('#featured-art'),
  featuredTime: document.querySelector('#featured-time'),
  featuredTitle: document.querySelector('#featured-title'),
  gameSearch: document.querySelector('#game-search'),
  platformFilter: document.querySelector('#platform-filter'),
  resultsCount: document.querySelector('#results-count'),
  trophyLoadNote: document.querySelector('#trophy-load-note'),
  trophyLoadMessage: document.querySelector('#trophy-load-message'),
  trophyRetryButton: document.querySelector('#trophy-retry-button'),
  tableRegion: document.querySelector('.table-region'),
  table: document.querySelector('#game-table'),
  gamesBody: document.querySelector('#games-body'),
  noResults: document.querySelector('#no-results'),
  trophyDialog: document.querySelector('#trophy-dialog'),
  trophyDialogTitle: document.querySelector('#trophy-dialog-title'),
  trophyDialogPlatform: document.querySelector('#trophy-dialog-platform'),
  trophyDialogCover: document.querySelector('#trophy-dialog-cover'),
  trophyDialogClose: document.querySelector('#trophy-dialog-close'),
  trophyDetailStatus: document.querySelector('#trophy-detail-status'),
  trophyDetailRetry: document.querySelector('#trophy-detail-retry'),
  trophyCompletion: document.querySelector('#trophy-completion'),
  trophyCompletionCount: document.querySelector('#trophy-completion-count'),
  trophyCompletionProgress: document.querySelector('#trophy-completion-progress'),
  trophyControls: document.querySelector('#trophy-controls'),
  trophyFilterButtons: document.querySelectorAll('[data-trophy-filter]'),
  trophySpoilerToggle: document.querySelector('#trophy-spoiler-toggle'),
  trophyGroups: document.querySelector('#trophy-groups'),
};

function getSystemTheme() {
  return systemColorScheme.matches ? 'dark' : 'light';
}

function getCurrentTheme() {
  return document.documentElement.dataset.theme ?? getSystemTheme();
}

function updateThemeControl() {
  const isDark = getCurrentTheme() === 'dark';
  el.themeToggle.setAttribute('aria-pressed', String(isDark));
  el.themeToggle.setAttribute('aria-label', t(isDark ? 'switchToLight' : 'switchToDark'));
  el.themeLabel.textContent = t(isDark ? 'themeLight' : 'themeDark');
  el.themeIconMoon.hidden = isDark;
  el.themeIconSun.hidden = !isDark;
}

function applyLanguage(language) {
  state.language = Object.hasOwn(translations, language) ? language : 'en';
  el.languageSelect.value = state.language;
  document.documentElement.lang = getLocale();
  collator = new Intl.Collator(getLocale(), { numeric: true, sensitivity: 'base' });

  for (const node of document.querySelectorAll?.('[data-i18n]') ?? []) {
    node.textContent = t(node.dataset.i18n);
  }
  for (const node of document.querySelectorAll?.('[data-i18n-aria]') ?? []) {
    node.setAttribute('aria-label', t(node.dataset.i18nAria));
  }
  for (const node of document.querySelectorAll?.('[data-i18n-title]') ?? []) {
    node.setAttribute('title', t(node.dataset.i18nTitle));
  }
  for (const node of document.querySelectorAll?.('[data-i18n-placeholder]') ?? []) {
    node.setAttribute('placeholder', t(node.dataset.i18nPlaceholder));
  }

  updateThemeControl();
  el.connectionLabel.textContent = t(state.connected ? 'connectedPsn' : 'notConnected');
  el.onlineId.textContent = state.onlineId || t('playstationAccount');
  if (state.connected) {
    renderGames(state.games, state.lastUpdated, { resetSort: false, resetTrophies: false });
    updateTrophyLoadNote([...state.trophySummaries.values()].filter((summary) => summary.status === 'error').length);
    if (state.selectedGame) renderTrophyDialog();
  }
  if (state.liveMessage) el.liveStatus.textContent = t(state.liveMessage.key, state.liveMessage.values);
}

function applyThemePreference(theme) {
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
    colorSchemeMeta.content = theme;
  } else {
    delete document.documentElement.dataset.theme;
    colorSchemeMeta.content = 'light dark';
  }
  updateThemeControl();
}

function handleThemeToggle() {
  const nextTheme = getCurrentTheme() === 'dark' ? 'light' : 'dark';
  if (nextTheme === getSystemTheme()) {
    applyThemePreference(null);
    try {
      localStorage.removeItem(themeStorageKey);
    } catch {
      // The current tab can still follow the system preference without storage.
    }
  } else {
    applyThemePreference(nextTheme);
    try {
      localStorage.setItem(themeStorageKey, nextTheme);
    } catch {
      // Theme remains changed for this tab if browser storage is unavailable.
    }
  }
}

function handleThemeStorage(event) {
  if (event.key !== themeStorageKey && event.key !== null) return;
  applyThemePreference(event.newValue);
}

function setMessage(key, tone = 'info', values = {}) {
  state.liveMessage = { key, values };
  el.liveStatus.textContent = t(key, values);
  el.liveStatus.dataset.tone = tone;
  el.liveStatus.hidden = !key;
}

function updateControls() {
  el.connectButton.disabled = state.busy || !el.npsso.checkValidity();
  el.welcomeExit.disabled = state.busy;
  el.headerExit.hidden = !state.connected;
  el.headerExit.disabled = state.busy;
  el.refreshButton.disabled = !state.connected || state.busy;
  el.featuredGame.disabled = state.busy;
  el.featuredPrevious.disabled = state.busy;
  el.featuredNext.disabled = state.busy;
  el.disconnectButton.disabled = !state.connected || state.busy;
  el.exitButton.disabled = !state.connected || state.busy;
  el.gameSearch.disabled = !state.connected || state.busy;
  el.platformFilter.disabled = !state.connected || state.busy;
  el.trophyRetryButton.disabled = !state.connected || state.busy || state.trophyLoading;
}

function setBusy(busy) {
  state.busy = busy;
  updateControls();
}

function setConnected(connected, onlineId = null) {
  state.connected = connected;
  if (!connected) {
    state.trophyDetailRequest?.abort();
    state.trophyDetailRequest = null;
    state.trophyDetailCache.clear();
    state.trophyObserver?.disconnect();
    state.trophyObserver = null;
    if (el.trophyDialog.open) el.trophyDialog.close();
    state.trophySummaries = new Map();
    state.trophyLoading = false;
    state.selectedGame = null;
    state.trophyDetails = null;
    state.trophyDetailError = null;
    el.trophyLoadNote.hidden = true;
  }
  el.connectionIndicator.dataset.connected = String(connected);
  el.connectionLabel.textContent = t(connected ? 'connectedPsn' : 'notConnected');
  state.onlineId = typeof onlineId === 'string' && onlineId.trim()
    ? onlineId
    : null;
  el.onlineId.textContent = state.onlineId || t('playstationAccount');
  el.welcome.hidden = connected;
  el.dashboard.hidden = !connected;
  updateControls();
}

function safeMessage(code) {
  return apiMessageKeys[code] ?? 'networkError';
}

async function requestJson(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      cache: 'no-store',
      ...options,
    });
  } catch {
    throw Object.assign(new Error(t('networkError')), { code: 'NETWORK_ERROR' });
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw Object.assign(new Error(t('networkError')), { code: 'NETWORK_ERROR' });
  }

  if (!response.ok) {
    const code = typeof payload?.code === 'string' && apiMessageKeys[payload.code]
      ? payload.code
      : 'NETWORK_ERROR';
    throw Object.assign(new Error(safeMessage(code)), { code });
  }
  return payload;
}

function postJson(path, value) {
  return requestJson(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });
}

function formatDuration(seconds) {
  if (!Number.isSafeInteger(seconds) || seconds < 0) return t('notReported');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours === 0 && minutes === 0) return seconds === 0 ? t('zeroMinutes') : t('lessThanMinute');
  const minuteText = new Intl.NumberFormat(getLocale()).format(minutes);
  if (hours === 0) return `${minuteText} ${t('minutesUnit')}`;
  const hourText = new Intl.NumberFormat(getLocale()).format(hours);
  return `${hourText} ${t('hoursUnit')} ${minuteText} ${t('minutesUnit')}`;
}

function formatDate(value) {
  if (typeof value !== 'string') return t('notReported');
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? t('notReported') : new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(date);
}

function formatDateTime(value) {
  if (typeof value !== 'string') return t('notYet');
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? t('notYet') : new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function safeArtworkUrl(value, { trophy = false } = {}) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const legacyTrophyArtwork = trophy && url.hostname === 'trophy01.np.community.playstation.net'
      && /^\/trophy\/np\/.*\.(?:png|jpe?g|webp)$/i.test(url.pathname);
    return artHosts.has(url.hostname) || legacyTrophyArtwork ? url.href : null;
  } catch {
    return null;
  }
}

function createFallbackArt() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'cover-fallback');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M7 8.5h10a4 4 0 0 1 3.8 5.2l-.8 2.5a1.8 1.8 0 0 1-3 .8l-2-2H9l-2 2a1.8 1.8 0 0 1-3-.8l-.8-2.5A4 4 0 0 1 7 8.5Z');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.5');
  path.setAttribute('stroke-linejoin', 'round');
  const cross = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  cross.setAttribute('d', 'M7.3 11v3m-1.5-1.5h3M16.2 11.7h.01m1.5 1.5h.01');
  cross.setAttribute('stroke', 'currentColor');
  cross.setAttribute('stroke-width', '1.5');
  cross.setAttribute('stroke-linecap', 'round');
  svg.append(path, cross);
  return svg;
}

function createTrophyFallback(grade) {
  const fallback = document.createElement('span');
  fallback.className = `trophy-artwork-fallback trophy-artwork-fallback--${grade}`;
  fallback.setAttribute('aria-hidden', 'true');

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 32 27');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('aria-hidden', 'true');
  const cup = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  cup.setAttribute('d', 'M10 5h12v5a6 6 0 0 1-5 5.9V20h4v2H9v-2h4v-4.1A6 6 0 0 1 8 10V5h2Zm-2 2H5v3a4 4 0 0 0 3.2 3.9M22 7h5v3a4 4 0 0 1-3.2 3.9');
  cup.setAttribute('fill', 'none');
  cup.setAttribute('stroke', 'currentColor');
  cup.setAttribute('stroke-width', '1.8');
  cup.setAttribute('stroke-linecap', 'round');
  cup.setAttribute('stroke-linejoin', 'round');
  svg.append(cup);
  fallback.append(svg);
  return fallback;
}

function createTrophyArtwork(trophy, { hiddenLocked, eager }) {
  const artworkUrl = hiddenLocked ? null : safeArtworkUrl(trophy.iconUrl, { trophy: true });
  if (!artworkUrl) return createTrophyFallback(trophy.grade);

  const slot = document.createElement('span');
  slot.className = 'trophy-artwork-slot';
  slot.setAttribute('aria-hidden', 'true');
  const image = document.createElement('img');
  image.className = 'trophy-artwork';
  image.alt = '';
  image.width = 36;
  image.height = 36;
  image.loading = eager ? 'eager' : 'lazy';
  image.decoding = 'async';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('load', () => slot.classList.add('has-artwork'), { once: true });
  image.addEventListener('error', () => image.remove(), { once: true });
  slot.append(createTrophyFallback(trophy.grade), image);
  image.src = artworkUrl;
  return slot;
}

function createCover(game, { decorative = false, eager = false } = {}) {
  const frame = document.createElement('span');
  frame.className = 'cover-frame';

  const imageUrl = safeArtworkUrl(game.imageUrl);
  if (!imageUrl) {
    frame.append(createFallbackArt());
    return frame;
  }

  const image = document.createElement('img');
  image.className = 'cover-image';
  image.alt = decorative ? '' : `${game.title} — ${t('coverArt')}`;
  image.width = 48;
  image.height = 60;
  image.loading = eager ? 'eager' : 'lazy';
  image.decoding = 'async';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => {
    image.remove();
    frame.append(createFallbackArt());
  }, { once: true });
  image.src = imageUrl;
  frame.append(image);
  return frame;
}

function createGameRow(game) {
  const row = document.createElement('tr');
  row.className = 'game-row--interactive';
  row.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('button, a, input, select')) return;
    openTrophyDialog(game);
  });

  const titleCell = document.createElement('th');
  titleCell.scope = 'row';
  titleCell.className = 'game-identity';
  const titleButton = document.createElement('button');
  titleButton.className = 'game-title-button';
  titleButton.type = 'button';
  titleButton.setAttribute('aria-haspopup', 'dialog');
  titleButton.setAttribute('aria-label', t('viewTrophyDetails', { title: game.title }));
  titleButton.addEventListener('click', () => openTrophyDialog(game));
  const title = document.createElement('span');
  title.className = 'game-title';
  title.textContent = game.title;
  titleButton.append(createCover(game, { decorative: true }), title);
  titleCell.append(titleButton);
  row.append(titleCell);

  const platformCell = document.createElement('td');
  const platform = document.createElement('span');
  platform.className = 'platform-tag';
  platform.textContent = game.platform === 'Unknown' ? t('unknown') : game.platform;
  platformCell.append(platform);

  const durationCell = document.createElement('td');
  durationCell.className = 'duration-cell';
  durationCell.textContent = formatDuration(game.durationSeconds);
  row.append(durationCell);

  const trophyCell = document.createElement('td');
  trophyCell.className = 'trophy-cell';
  row.append(trophyCell, platformCell);

  const firstPlayedCell = document.createElement('td');
  firstPlayedCell.className = 'date-cell';
  if (game.firstPlayedAt) {
    const firstPlayed = document.createElement('time');
    firstPlayed.dateTime = game.firstPlayedAt;
    firstPlayed.textContent = formatDate(game.firstPlayedAt);
    firstPlayedCell.append(firstPlayed);
  } else {
    firstPlayedCell.textContent = t('notReported');
  }
  row.append(firstPlayedCell);

  const lastPlayedCell = document.createElement('td');
  lastPlayedCell.className = 'date-cell';
  if (game.lastPlayedAt) {
    const lastPlayed = document.createElement('time');
    lastPlayed.dateTime = game.lastPlayedAt;
    lastPlayed.textContent = formatDate(game.lastPlayedAt);
    lastPlayedCell.append(lastPlayed);
  } else {
    lastPlayedCell.textContent = t('notReported');
  }
  row.append(lastPlayedCell);

  return { game, element: row, trophyCell };
}

function renderTrophyCells() {
  for (const row of state.rows) {
    const summary = typeof row.game.titleId === 'string'
      ? state.trophySummaries.get(row.game.titleId)
      : null;
    const label = document.createElement('span');
    label.className = 'trophy-count';

    if (summary?.status === 'available' && Number.isSafeInteger(summary.earned) && Number.isSafeInteger(summary.total)) {
      label.textContent = t('trophyCount', { earned: summary.earned, total: summary.total });
      label.setAttribute('aria-label', `${t('trophies')}: ${label.textContent}`);
    } else if (state.trophyLoading && (!summary || summary.status === 'error')) {
      label.classList.add('trophy-count--loading');
      label.textContent = t('trophyLoading');
      label.setAttribute('aria-label', `${t('trophies')}: ${t('trophyLoading')}`);
    } else if (summary?.status === 'error') {
      label.classList.add('trophy-count--error');
      label.textContent = t('trophyError');
      label.setAttribute('aria-label', `${t('trophies')}: ${t('trophySummaryError')}`);
    } else {
      label.classList.add('trophy-count--unavailable');
      label.textContent = t('trophyUnavailable');
      label.setAttribute('aria-label', `${t('trophies')}: ${t('trophyUnavailable')}`);
    }

    row.trophyCell.replaceChildren(label);
  }
}

function updateTrophyLoadNote(failedCount) {
  el.trophyLoadNote.hidden = failedCount === 0;
  el.trophyLoadMessage.textContent = failedCount === 0
    ? ''
    : t('trophySummaryError');
  el.trophyRetryButton.hidden = failedCount === 0;
  el.trophyRetryButton.disabled = !state.connected || state.busy || state.trophyLoading;
}

function trophyRows(details) {
  if (!Array.isArray(details?.sets)) return [];
  return details.sets.flatMap((set) => Array.isArray(set?.groups)
    ? set.groups.flatMap((group) => Array.isArray(group?.trophies) ? group.trophies : [])
    : []);
}

function showTrophyCompletion(earned, total) {
  if (!Number.isSafeInteger(earned) || !Number.isSafeInteger(total) || total <= 0) return;
  el.trophyCompletion.hidden = false;
  const label = t('trophyCount', { earned, total });
  el.trophyCompletionCount.textContent = label;
  el.trophyCompletionProgress.value = earned / total * 100;
  el.trophyCompletionProgress.setAttribute('aria-label', label);
}

function renderTrophyDialog({ animateGroups = false } = {}) {
  const game = state.selectedGame;
  if (!game) return;

  el.trophyDialogTitle.textContent = game.title;
  el.trophyDialogPlatform.textContent = game.platform === 'Unknown' ? t('unknown') : game.platform;
  const coverKey = `${state.language}|${game.titleId ?? ''}|${game.title}|${game.imageUrl ?? ''}`;
  if (el.trophyDialogCover.dataset.gameKey !== coverKey) {
    el.trophyDialogCover.dataset.gameKey = coverKey;
    el.trophyDialogCover.replaceChildren(createCover(game));
  }
  el.trophyCompletion.hidden = true;
  el.trophyControls.hidden = true;
  el.trophyDetailRetry.hidden = true;
  el.trophyDetailStatus.classList.remove('is-loading');
  el.trophyGroups.replaceChildren();
  state.trophyObserver?.disconnect();
  state.trophyObserver = null;

  if (state.trophyDetailError) {
    el.trophyDetailStatus.textContent = t(state.trophyDetailError);
    el.trophyDetailStatus.hidden = false;
    el.trophyDetailRetry.hidden = state.trophyDetailError === 'trophyUnavailable' || state.trophyDetailError === 'trophyNoDetails';
    return;
  }
  if (!state.trophyDetails) {
    const summary = state.trophySummaries.get(game.titleId);
    if (summary?.status === 'available') showTrophyCompletion(summary.earned, summary.total);
    el.trophyDetailStatus.textContent = t('trophyDetailsLoading');
    el.trophyDetailStatus.classList.add('is-loading');
    el.trophyDetailStatus.hidden = false;
    return;
  }

  const trophies = trophyRows(state.trophyDetails);
  if (trophies.length === 0) {
    el.trophyDetailStatus.textContent = t('trophyNoDetails');
    el.trophyDetailStatus.hidden = false;
    return;
  }

  el.trophyDetailStatus.hidden = true;
  el.trophyControls.hidden = false;
  const earnedCount = trophies.filter((trophy) => trophy.earned).length;
  showTrophyCompletion(earnedCount, trophies.length);

  for (const button of el.trophyFilterButtons) {
    const selected = button.dataset.trophyFilter === state.trophyFilter;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  el.trophySpoilerToggle.setAttribute('aria-pressed', String(state.revealHiddenTrophies));
  el.trophySpoilerToggle.textContent = t(state.revealHiddenTrophies ? 'hideHiddenTrophies' : 'revealHiddenTrophies');

  let visibleCount = 0;
  const eagerTrophyCount = 8;
  for (const set of state.trophyDetails.sets) {
    for (const group of set.groups ?? []) {
      const filteredTrophies = (group.trophies ?? []).filter((trophy) => {
        if (state.trophyFilter === 'earned') return trophy.earned;
        if (state.trophyFilter === 'locked') return !trophy.earned;
        return true;
      });
      if (filteredTrophies.length === 0) continue;

      const section = document.createElement('section');
      section.className = 'trophy-group';
      const heading = document.createElement('h3');
      heading.className = 'trophy-group-title';
      heading.textContent = group.name || set.title || game.title;
      section.append(heading);

      if (state.trophyDetails.sets.length > 1) {
        const setMeta = document.createElement('p');
        setMeta.className = 'trophy-set-meta';
        setMeta.textContent = [set.title, set.platform].filter(Boolean).join(' · ');
        section.append(setMeta);
      }

      const list = document.createElement('ul');
      list.className = 'trophy-list';
      for (const trophy of filteredTrophies) {
        const item = document.createElement('li');
        item.className = `trophy-item${trophy.earned ? ' is-earned' : ''}`;
        const hiddenLocked = trophy.hidden && !trophy.earned && !state.revealHiddenTrophies;

        const itemHeading = document.createElement('div');
        itemHeading.className = 'trophy-item-heading';
        const identity = document.createElement('div');
        identity.className = 'trophy-identity';
        identity.append(createTrophyArtwork(trophy, { hiddenLocked, eager: visibleCount < eagerTrophyCount }));
        visibleCount += 1;
        const name = document.createElement('h4');
        name.className = 'trophy-name';
        name.textContent = hiddenLocked ? t('hiddenTrophyName') : trophy.name || t('trophies');
        identity.append(name);
        const grade = document.createElement('span');
        grade.className = `trophy-grade trophy-grade--${trophy.grade}`;
        grade.textContent = t(trophy.grade);
        itemHeading.append(identity, grade);

        const status = document.createElement('span');
        status.className = 'trophy-status';
        status.textContent = t(trophy.earned ? 'earnedLabel' : 'lockedLabel');

        const description = document.createElement('p');
        description.className = 'trophy-description';
        description.textContent = hiddenLocked
          ? t('hiddenTrophyDescription')
          : trophy.description || '';

        item.append(itemHeading, status, description);
        if (trophy.earned && trophy.earnedAt) {
          const earnedAt = document.createElement('time');
          earnedAt.className = 'trophy-earned-at';
          earnedAt.dateTime = trophy.earnedAt;
          earnedAt.textContent = t('unlockedAt', { date: formatDate(trophy.earnedAt) });
          item.append(earnedAt);
        }
        list.append(item);
      }
      section.append(list);
      el.trophyGroups.append(section);
    }
  }

  if (visibleCount === 0) {
    const empty = document.createElement('p');
    empty.className = 'trophy-filter-empty';
    empty.textContent = t('noTrophiesForFilter');
    el.trophyGroups.append(empty);
    return;
  }

  if (!animateGroups) return;
  const groups = [...el.trophyGroups.querySelectorAll('.trophy-group')];
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

  try {
    // A trophy group can be taller than the dialog; reveal it as soon as any slice enters the viewport.
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }, { root: el.trophyDialog.querySelector('.trophy-dialog-content'), threshold: 0 });
    state.trophyObserver = observer;
    for (const group of groups) {
      group.classList.add('trophy-group--reveal');
      observer.observe(group);
    }
  } catch {
    state.trophyObserver?.disconnect();
    state.trophyObserver = null;
    for (const group of groups) group.classList.add('is-visible');
  }
}

async function loadTrophyDetails({ retry = false } = {}) {
  const game = state.selectedGame;
  if (!game) return;
  if (typeof game.titleId !== 'string' || !supportedTitleIdPattern.test(game.titleId)) {
    state.trophyDetails = null;
    state.trophyDetailError = 'trophyNoDetails';
    renderTrophyDialog();
    return;
  }
  state.trophyDetailRequest?.abort();
  const request = new AbortController();
  state.trophyDetailRequest = request;
  const timeout = setTimeout(() => request.abort(), 16_000);
  state.trophyDetails = null;
  state.trophyDetailError = null;
  renderTrophyDialog();

  try {
    const retryQuery = retry ? '?retry=1' : '';
    const details = await requestJson(`/api/games/${encodeURIComponent(game.titleId)}/trophies${retryQuery}`, { signal: request.signal });
    if (state.trophyDetailRequest !== request || !el.trophyDialog.open) return;
    state.trophyDetailCache.set(game.titleId, details);
    state.trophyDetails = details;
    renderTrophyDialog({ animateGroups: true });
  } catch (error) {
    if (state.trophyDetailRequest !== request || !el.trophyDialog.open) return;
    state.trophyDetailError = error?.code === 'TROPHY_UNAVAILABLE'
      ? 'trophyNoDetails'
      : 'trophyDetailsError';
    renderTrophyDialog();
  } finally {
    clearTimeout(timeout);
    if (state.trophyDetailRequest === request) state.trophyDetailRequest = null;
  }
}

function openTrophyDialog(game) {
  if (!game || !el.trophyDialog || state.busy) return;
  state.selectedGame = game;
  state.trophyDetails = state.trophyDetailCache.get(game.titleId) ?? null;
  state.trophyDetailError = null;
  state.trophyFilter = 'all';
  state.revealHiddenTrophies = false;
  renderTrophyDialog();
  el.trophyDialog.showModal();
  if (!state.trophyDetails) void loadTrophyDetails();
}

async function closeTrophyDialog() {
  const dialog = el.trophyDialog;
  if (!dialog.open || dialog.hasAttribute('data-closing')) return;

  // Keep the dialog in the top layer through its exit on browsers without overlay transitions.
  if (!globalThis.CSS?.supports?.('overlay', 'auto') && typeof dialog.getAnimations === 'function') {
    dialog.setAttribute('data-closing', '');
    await Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished));
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

function renderFeaturedGame(direction = '') {
  const featured = state.featuredGames[state.featuredIndex];
  el.featuredCarousel.hidden = !featured;
  el.featuredControls.hidden = state.featuredGames.length < 2;
  el.featuredGame.onclick = featured ? () => openTrophyDialog(featured) : null;
  el.featuredArt.replaceChildren(...(featured ? [createCover(featured, { decorative: true, eager: true })] : []));
  if (featured && direction) window.plaTimeMotion?.slideCover(el.featuredArt.firstElementChild, direction);
  if (!featured) {
    el.featuredStatus.textContent = '';
    return;
  }

  el.featuredTitle.textContent = featured.title;
  el.featuredTime.textContent = formatDuration(featured.durationSeconds);
  const index = state.featuredIndex + 1;
  const total = state.featuredGames.length;
  const format = new Intl.NumberFormat(getLocale());
  el.featuredIndex.textContent = `${format.format(index)} / ${format.format(total)}`;
  el.featuredStatus.textContent = t('featuredPosition', { index, total, title: featured.title });
  el.featuredGame.setAttribute('aria-label', t('viewTrophyDetails', { title: featured.title }));
}

function stepFeaturedGame(step) {
  const count = state.featuredGames.length;
  if (count < 2 || state.busy) return;
  state.featuredIndex = (state.featuredIndex + step + count) % count;
  renderFeaturedGame(step < 0 ? 'previous' : 'next');
}

function renderTopGames(games) {
  el.topGames.replaceChildren();
  const ranked = games
    .filter((game) => Number.isSafeInteger(game.durationSeconds) && game.durationSeconds >= 0)
    .slice()
    .sort((left, right) => right.durationSeconds - left.durationSeconds)
    .slice(0, 5);
  const maximum = ranked[0]?.durationSeconds ?? 0;
  const previous = state.featuredGames[state.featuredIndex];
  state.featuredGames = ranked;
  state.featuredIndex = Math.max(0, ranked.indexOf(previous));
  renderFeaturedGame();

  if (ranked.length === 0) {
    el.topGamesEmpty.hidden = false;
    return;
  }
  el.topGamesEmpty.hidden = true;

  ranked.forEach((game, index) => {
    const item = document.createElement('li');
    item.className = 'top-game';
    if (!supportsSiblingIndex) item.style.setProperty('--playtime-list-index', String(index + 1));

    const rank = document.createElement('span');
    rank.className = 'top-game-rank';
    rank.textContent = new Intl.NumberFormat(getLocale(), { minimumIntegerDigits: 2, useGrouping: false }).format(index + 1);

    const title = document.createElement('span');
    title.className = 'top-game-title';
    title.textContent = game.title;

    const duration = document.createElement('span');
    duration.className = 'top-game-duration';
    duration.textContent = formatDuration(game.durationSeconds);

    const track = document.createElement('span');
    track.className = 'playtime-track';
    track.setAttribute('aria-hidden', 'true');
    const percent = maximum === 0 ? 0 : Math.round((game.durationSeconds / maximum) * 100);
    const graphic = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    graphic.setAttribute('viewBox', '0 0 100 8');
    graphic.setAttribute('preserveAspectRatio', 'none');
    graphic.setAttribute('focusable', 'false');
    graphic.setAttribute('aria-hidden', 'true');
    graphic.classList.add('playtime-track-svg');
    const fill = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    fill.setAttribute('class', 'playtime-track-fill');
    fill.setAttribute('x', '0');
    fill.setAttribute('y', '0');
    fill.setAttribute('width', String(percent));
    fill.setAttribute('height', '8');
    fill.setAttribute('rx', '0.4');
    fill.setAttribute('ry', '4');
    graphic.append(fill);
    track.append(graphic);

    item.append(rank, title, duration, track);
    el.topGames.append(item);
  });
}

function summaryFor(games) {
  let totalDurationSeconds = games.length === 0 ? 0 : null;
  let latestPlayedAt = null;
  for (const game of games) {
    if (Number.isSafeInteger(game.durationSeconds) && game.durationSeconds >= 0) {
      totalDurationSeconds = (totalDurationSeconds ?? 0) + game.durationSeconds;
    }
    if (game.lastPlayedAt && (!latestPlayedAt || game.lastPlayedAt > latestPlayedAt)) {
      latestPlayedAt = game.lastPlayedAt;
    }
  }
  return { totalDurationSeconds, gameCount: games.length, latestPlayedAt };
}

function renderSummary(games, lastUpdated) {
  const summary = summaryFor(games);
  el.totalPlaytime.textContent = formatDuration(summary.totalDurationSeconds);
  el.gameCount.textContent = new Intl.NumberFormat(getLocale()).format(summary.gameCount);
  el.latestActivity.textContent = summary.latestPlayedAt ? formatDate(summary.latestPlayedAt) : t('notReported');

  const refreshedAt = formatDateTime(lastUpdated);
  if (lastUpdated) el.lastRefreshed.dateTime = lastUpdated;
  else el.lastRefreshed.removeAttribute('datetime');
  el.lastRefreshed.textContent = refreshedAt;
}

function currentSortValue(game, key) {
  const value = game[key];
  if (key === 'firstPlayedAt' || key === 'lastPlayedAt') {
    return typeof value === 'string' ? Date.parse(value) : null;
  }
  return value;
}

function compareGames(left, right, key, direction) {
  const leftValue = currentSortValue(left, key);
  const rightValue = currentSortValue(right, key);
  if (leftValue == null && rightValue == null) return 0;
  if (leftValue == null) return 1;
  if (rightValue == null) return -1;

  const order = typeof leftValue === 'number' && typeof rightValue === 'number'
    ? leftValue - rightValue
    : collator.compare(String(leftValue), String(rightValue));
  return direction === 'ascending' ? order : -order;
}

function updateSortHeaders() {
  for (const header of el.table.tHead.rows[0].cells) header.removeAttribute('aria-sort');
  const current = el.table.querySelector(`th[data-sort-key="${state.sortKey}"]`);
  current?.setAttribute('aria-sort', state.sortDirection);
}

function filterRows(announce = true) {
  const query = el.gameSearch.value.trim();
  const platform = el.platformFilter.value;
  const searchValue = query.toLocaleLowerCase(getLocale());
  let visible = 0;

  for (const row of state.rows) {
    const titleMatches = row.game.title.toLocaleLowerCase(getLocale()).includes(searchValue);
    const platformMatches = platform === 'all' || row.game.platform === platform;
    row.element.hidden = !(titleMatches && platformMatches);
    if (!row.element.hidden) visible += 1;
  }

  el.resultsCount.textContent = t('resultCount', { visible, total: state.games.length });
  const emptyData = state.games.length === 0;
  el.noResults.hidden = visible !== 0;
  el.noResults.textContent = emptyData
    ? t('noGamesReturned')
    : t('noResults');

  if (announce && state.connected) {
    el.tableRegion.scrollTop = 0;
    setMessage(visible === state.games.length
      ? (visible === 1 ? 'showingOne' : 'showingMany')
      : 'showingSome', 'info', { visible, total: state.games.length });
  }
}

function applySort(key, button) {
  if (key === state.sortKey) {
    state.sortDirection = state.sortDirection === 'ascending' ? 'descending' : 'ascending';
  } else {
    state.sortKey = key;
    state.sortDirection = 'ascending';
  }

  state.rows.sort((left, right) => compareGames(left.game, right.game, key, state.sortDirection));
  const reorder = () => {
    el.tableRegion.scrollTop = 0;
    for (const row of state.rows) {
      if (typeof el.gamesBody.moveBefore === 'function') el.gamesBody.moveBefore(row.element, null);
      else el.gamesBody.append(row.element);
    }
  };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && state.rows.length <= 60 && typeof el.tableRegion?.startViewTransition === 'function') {
    el.tableRegion.startViewTransition(reorder);
  } else {
    reorder();
  }
  updateSortHeaders();
  filterRows(false);
  button?.focus({ preventScroll: true });
  const labelKey = {
    title: 'gameTitle',
    platform: 'platform',
    durationSeconds: 'totalPlaytime',
    firstPlayedAt: 'firstPlayed',
    lastPlayedAt: 'lastPlayed',
  }[key] ?? 'gameTitle';
  setMessage('sortStatus', 'info', { labelKey, directionKey: state.sortDirection });
}

function renderGames(games, lastUpdated, { resetSort = true, resetTrophies = true } = {}) {
  state.games = Array.isArray(games) ? games : [];
  state.lastUpdated = lastUpdated;
  if (resetTrophies) {
    state.trophyDetailCache.clear();
    el.tableRegion.scrollTop = 0;
    state.trophySummaries = new Map();
    state.trophyLoading = state.connected && state.games.length > 0;
  }
  state.rows = state.games.map(createGameRow);

  if (resetSort) {
    state.sortKey = 'durationSeconds';
    state.sortDirection = 'descending';
  }
  state.rows.sort((left, right) => compareGames(left.game, right.game, state.sortKey, state.sortDirection));
  el.gamesBody.replaceChildren(...state.rows.map((row) => row.element));
  updateSortHeaders();
  renderTrophyCells();
  renderSummary(state.games, lastUpdated);
  renderTopGames(state.games);
  filterRows(false);
}

async function loadTrophySummaries({ retry = false } = {}) {
  if (!state.connected) return;
  const games = state.games;
  if (games.length === 0) {
    state.trophyLoading = false;
    state.trophySummaries = new Map();
    updateTrophyLoadNote(0);
    return;
  }

  if (!retry) state.trophySummaries = new Map();
  state.trophyLoading = true;
  renderTrophyCells();
  updateTrophyLoadNote(0);

  try {
    const summaries = await requestJson(retry ? '/api/trophies?retry=1' : '/api/trophies');
    if (state.games !== games || !state.connected) return;
    if (!Array.isArray(summaries)) throw Object.assign(new Error(t('networkError')), { code: 'NETWORK_ERROR' });
    state.trophySummaries = new Map(summaries
      .filter((summary) => typeof summary?.titleId === 'string')
      .map((summary) => [summary.titleId, summary]));
    const failedCount = summaries.filter((summary) => summary?.status === 'error').length;
    updateTrophyLoadNote(failedCount);
  } catch {
    if (state.games !== games || !state.connected) return;
    state.trophySummaries = new Map();
    for (const game of games) {
      if (typeof game.titleId === 'string') {
        state.trophySummaries.set(game.titleId, { titleId: game.titleId, status: 'error' });
      }
    }
    updateTrophyLoadNote(games.filter((game) => typeof game.titleId === 'string').length);
  } finally {
    if (state.games === games && state.connected) {
      state.trophyLoading = false;
      renderTrophyCells();
      el.trophyRetryButton.disabled = !state.connected || state.busy;
    }
  }
}

async function loadConnectedAccount(status, { announce = true } = {}) {
  setConnected(true, status.onlineId);
  const games = await requestJson('/api/games');
  renderGames(games, status.lastUpdated);
  void loadTrophySummaries();
  if (announce) {
    setMessage(games.length === 0 ? 'connectedEmpty' : 'connectedLoaded', 'success', {
      count: games.length,
      gamesWordKey: games.length === 1 ? 'gameWord' : 'gamesWord',
    });
  }
}

async function handleConnect(event) {
  event.preventDefault();
  if (state.busy) return;
  if (!el.connectForm.reportValidity()) return;

  let token = el.npsso.value;
  el.npsso.value = '';
  el.connectButton.disabled = true;
  setBusy(true);
  setMessage('connectLoading', 'info');

  try {
    const request = postJson('/api/connect', { npsso: token });
    token = '';
    const status = await request;
    await loadConnectedAccount(status);
  } catch (error) {
    setConnected(false);
    renderGames([], null);
    setMessage(safeMessage(error?.code), 'error');
  } finally {
    token = '';
    setBusy(false);
  }
}

async function handleRefresh() {
  if (!state.connected || state.busy) return;
  el.refreshButton.setAttribute('aria-busy', 'true');
  setBusy(true);
  setMessage('refreshLoading', 'info');
  try {
    const status = await postJson('/api/refresh', {});
    await loadConnectedAccount(status, { announce: false });
    setMessage('refreshSuccess', 'success', {
      count: state.games.length,
      gamesWordKey: state.games.length === 1 ? 'gameWord' : 'gamesWord',
    });
  } catch (error) {
    setConnected(false);
    state.games = [];
    state.rows = [];
    el.gamesBody.replaceChildren();
    renderSummary([], null);
    renderTopGames([]);
    filterRows(false);
    setMessage(safeMessage(error?.code), 'error');
  } finally {
    el.refreshButton.removeAttribute('aria-busy');
    setBusy(false);
  }
}

async function handleDisconnect() {
  if (!state.connected || state.busy) return;
  setBusy(true);
  setMessage('disconnectLoading', 'info');
  try {
    await postJson('/api/disconnect', {});
    state.games = [];
    state.rows = [];
    state.lastUpdated = null;
    el.gamesBody.replaceChildren();
    el.gameSearch.value = '';
    el.platformFilter.value = 'all';
    renderSummary([], null);
    renderTopGames([]);
    filterRows(false);
    setConnected(false);
    setMessage('disconnectedSuccess', 'success');
  } catch (error) {
    setMessage(safeMessage(error?.code), 'error');
  } finally {
    setBusy(false);
  }
}

async function handleExit() {
  if (state.busy) return;
  setBusy(true);
  setMessage('exitLoading', 'info');
  try {
    await postJson('/api/exit', {});
    state.games = [];
    state.rows = [];
    el.gamesBody.replaceChildren();
    setConnected(false);
    setMessage('exitSuccess', 'success');
    el.headerExit.disabled = true;
    el.welcomeExit.disabled = true;
  } catch (error) {
    setMessage(safeMessage(error?.code), 'error');
    setBusy(false);
  }
}

function handleSortCommand(event) {
  if (event.command !== '--sort') return;
  const button = event.source;
  if (!(button instanceof HTMLButtonElement) || !button.dataset.sort) return;
  applySort(button.dataset.sort, button);
}

function handleSortFallback(event) {
  const button = event.target instanceof Element
    ? event.target.closest('button[data-sort]')
    : null;
  if (!button) return;
  applySort(button.dataset.sort, button);
}

function handleTrophyFilter(event) {
  const button = event.target instanceof Element
    ? event.target.closest('[data-trophy-filter]')
    : null;
  if (!button || !['all', 'earned', 'locked'].includes(button.dataset.trophyFilter)) return;
  state.trophyFilter = button.dataset.trophyFilter;
  renderTrophyDialog();
}

async function initialize() {
  el.languageSelect.addEventListener('change', () => applyLanguage(el.languageSelect.value));
  applyLanguage('en');

  el.themeToggle.addEventListener('click', handleThemeToggle);
  window.addEventListener('storage', handleThemeStorage);
  if (typeof systemColorScheme.addEventListener === 'function') {
    systemColorScheme.addEventListener('change', updateThemeControl);
  } else {
    systemColorScheme.addListener(updateThemeControl);
  }

  el.npsso.addEventListener('input', updateControls);
  el.connectForm.addEventListener('submit', handleConnect);
  el.refreshButton.addEventListener('click', handleRefresh);
  el.disconnectButton.addEventListener('click', handleDisconnect);
  el.exitButton.addEventListener('click', handleExit);
  el.headerExit.addEventListener('click', handleExit);
  el.welcomeExit.addEventListener('click', handleExit);
  el.gameSearch.addEventListener('input', () => filterRows(true));
  el.platformFilter.addEventListener('change', () => filterRows(true));
  el.featuredPrevious.addEventListener('click', () => stepFeaturedGame(-1));
  el.featuredNext.addEventListener('click', () => stepFeaturedGame(1));
  el.trophyRetryButton.addEventListener('click', () => { void loadTrophySummaries({ retry: true }); });
  el.trophyDialogClose.addEventListener('click', () => { void closeTrophyDialog(); });
  el.trophyDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    void closeTrophyDialog();
  });
  el.trophyDetailRetry.addEventListener('click', () => { void loadTrophyDetails({ retry: true }); });
  el.trophyDialog.querySelector('.trophy-filters').addEventListener('click', handleTrophyFilter);
  el.trophySpoilerToggle.addEventListener('click', () => {
    state.revealHiddenTrophies = !state.revealHiddenTrophies;
    renderTrophyDialog();
  });
  el.trophyDialog.addEventListener('close', () => {
    el.trophyDialog.removeAttribute('data-closing');
    state.trophyDetailRequest?.abort();
    state.trophyDetailRequest = null;
    state.trophyObserver?.disconnect();
    state.trophyObserver = null;
    state.selectedGame = null;
    state.trophyDetails = null;
    state.trophyDetailError = null;
  });

  if ('commandForElement' in HTMLButtonElement.prototype) {
    el.table.addEventListener('command', handleSortCommand);
  } else {
    for (const button of el.table.querySelectorAll('button[data-sort]')) {
      button.addEventListener('click', handleSortFallback);
    }
  }

  el.npsso.disabled = false;
  setBusy(true);

  try {
    const status = await requestJson('/api/status');
    if (status.connected) {
      await loadConnectedAccount(status, { announce: false });
      setMessage(state.games.length === 0 ? 'connectedEmpty' : 'connectedLoaded', 'success', {
        count: state.games.length,
        gamesWordKey: state.games.length === 1 ? 'gameWord' : 'gamesWord',
      });
    } else {
      setConnected(false);
    }
  } catch {
    const message = state.connected ? 'restoreGamesFailure' : 'restoreUnavailable';
    setConnected(false);
    setMessage(message, 'error');
  } finally {
    setBusy(false);
  }
}

initialize();
