// Local strings for the simulated setup flow. Keys mirror the state or action ID.
const names =
  'app scan skip bind unbind disconnect grant later cancel valid invalid retry change list password scanning pairing connecting activating binding bound unbound success offline wrong timeout pending title idle'.split(
    ' ',
  )
const rows = {
  'zh-Hans':
    '模拟 App 配网|搜索 Wi-Fi|跳过|模拟 App 绑定|解除绑定|断开连接|授权绑定|暂不绑定|取消|使用示例密码|模拟密码错误|重试|更换网络|选择网络|模拟密码验证|正在搜索…|正在配对…|正在连接…|正在激活…|正在绑定…|已绑定|已解除绑定|已连接|请先连接 Wi-Fi|密码错误|连接超时|允许 App 绑定？|设备配网|未连接',
  'zh-Hant':
    '模擬 App 配網|搜尋 Wi-Fi|略過|模擬 App 綁定|解除綁定|中斷連線|授權綁定|暫不綁定|取消|使用範例密碼|模擬密碼錯誤|重試|更換網路|選擇網路|模擬密碼驗證|正在搜尋…|正在配對…|正在連線…|正在啟用…|正在綁定…|已綁定|已解除綁定|已連線|請先連上 Wi-Fi|密碼錯誤|連線逾時|允許 App 綁定？|裝置配網|未連線',
  en: 'App setup demo|Find Wi-Fi|Skip|Link app (demo)|Unlink app|Disconnect|Allow link|Not now|Cancel|Use test password|Try wrong password|Retry|Change network|Choose a network|Password demo|Searching…|Pairing…|Connecting…|Activating…|Linking…|App linked|App unlinked|Connected|Connect to Wi-Fi first|Wrong password|Connection timed out|Allow app link?|Wi-Fi setup|Not connected',
  ja: 'アプリで接続（デモ）|Wi-Fi を検索|スキップ|アプリ連携（デモ）|連携解除|切断|連携を許可|後で|キャンセル|テスト用パスワード|パスワードエラーのテスト|再試行|ネットワークを変更|ネットワークを選択|パスワード認証デモ|検索中…|ペアリング中…|接続中…|有効化中…|連携中…|連携済み|連携解除済み|接続済み|まず Wi-Fi に接続|パスワードが違います|タイムアウト|アプリと連携しますか？|Wi-Fi 設定|未接続',
  de: 'Per App (Demo)|WLAN suchen|Überspringen|App koppeln (Demo)|App entkoppeln|Trennen|Zulassen|Später|Abbrechen|Testpasswort verwenden|Falsches Passwort testen|Erneut versuchen|Netz wechseln|Netz wählen|Passwortdemo|Suche…|Koppeln…|Verbinden…|Aktivieren…|Verknüpfen…|App verknüpft|App getrennt|Verbunden|Erst WLAN verbinden|Falsches Passwort|Zeitüberschreitung|App verknüpfen?|WLAN einrichten|Nicht verbunden',
  th: 'สาธิตการตั้งค่าผ่านแอป|ค้นหา Wi-Fi|ข้าม|สาธิตการเชื่อมแอป|เลิกเชื่อมแอป|ตัดการเชื่อมต่อ|อนุญาต|ไว้ภายหลัง|ยกเลิก|ใช้รหัสผ่านตัวอย่าง|ลองรหัสผ่านผิด|ลองอีกครั้ง|เปลี่ยนเครือข่าย|เลือกเครือข่าย|สาธิตการตรวจรหัส|กำลังค้นหา…|กำลังจับคู่…|กำลังเชื่อมต่อ…|กำลังเปิดใช้งาน…|กำลังเชื่อมแอป…|เชื่อมแอปแล้ว|เลิกเชื่อมแอปแล้ว|เชื่อมต่อแล้ว|เชื่อมต่อ Wi-Fi ก่อน|รหัสผ่านผิด|หมดเวลาเชื่อมต่อ|อนุญาตให้เชื่อมแอปไหม|ตั้งค่า Wi-Fi|ไม่ได้เชื่อมต่อ',
  ru: 'Через приложение (демо)|Поиск Wi-Fi|Пропустить|Привязать (демо)|Отвязать|Отключить|Разрешить|Позже|Отмена|Тестовый пароль|Неверный пароль|Повторить|Сменить сеть|Выберите сеть|Проверка пароля (демо)|Поиск…|Сопряжение…|Подключение…|Активация…|Привязка…|Привязано|Отвязано|Подключено|Подключите Wi-Fi|Неверный пароль|Время истекло|Привязать приложение?|Настройка Wi-Fi|Нет подключения',
  ko: '앱 설정 데모|Wi-Fi 검색|건너뛰기|앱 연결 데모|연동 해제|연결 해제|연동 허용|나중에|취소|예제 암호 사용|암호 오류 테스트|다시 시도|네트워크 변경|네트워크 선택|암호 확인 데모|검색 중…|페어링 중…|연결 중…|활성화 중…|연동 중…|연동됨|연동 해제됨|연결됨|먼저 Wi-Fi에 연결|암호 오류|연결 시간 초과|앱 연동을 허용할까요?|Wi-Fi 설정|연결 안 됨',
  vi: 'Mô phỏng qua ứng dụng|Tìm Wi-Fi|Bỏ qua|Liên kết ứng dụng (thử)|Hủy liên kết|Ngắt kết nối|Cho phép liên kết|Để sau|Hủy|Dùng mật khẩu mẫu|Thử mật khẩu sai|Thử lại|Đổi mạng|Chọn mạng|Mô phỏng mật khẩu|Đang tìm…|Đang ghép đôi…|Đang kết nối…|Đang kích hoạt…|Đang liên kết…|Đã liên kết|Đã hủy liên kết|Đã kết nối|Hãy kết nối Wi-Fi|Sai mật khẩu|Hết thời gian|Cho phép liên kết?|Thiết lập Wi-Fi|Chưa kết nối',
  fr: 'Via l’appli (démo)|Chercher un Wi-Fi|Ignorer|Lier l’appli (démo)|Dissocier l’appli|Déconnecter|Autoriser|Plus tard|Annuler|Mot de passe test|Essayer un code erroné|Réessayer|Changer de réseau|Choisir un réseau|Mot de passe (démo)|Recherche…|Jumelage…|Connexion…|Activation…|Association…|Appli liée|Appli dissociée|Connecté|Connectez le Wi-Fi|Mot de passe incorrect|Délai dépassé|Autoriser la liaison ?|Réglage Wi-Fi|Déconnecté',
  tr: 'Uygulama demosu|Wi-Fi ara|Atla|Bağla (demo)|Eşlemeyi kaldır|Bağlantıyı kes|İzin ver|Sonra|İptal|Test parolasını kullan|Yanlış parola dene|Yeniden dene|Ağı değiştir|Ağ seç|Parola demosu|Aranıyor…|Eşleştiriliyor…|Bağlanıyor…|Etkinleştiriliyor…|Eşleniyor…|Eşlendi|Eşleme kaldırıldı|Bağlandı|Önce Wi-Fi’ye bağlan|Parola yanlış|Zaman aşımı|Uygulamayı eşle?|Wi-Fi ayarı|Bağlı değil',
  es: 'Desde la app (demo)|Buscar Wi-Fi|Omitir|Vincular app (demo)|Desvincular app|Desconectar|Permitir|Ahora no|Cancelar|Usar clave de prueba|Probar clave errónea|Reintentar|Cambiar de red|Seleccionar red|Clave de prueba|Buscando…|Emparejando…|Conectando…|Activando…|Vinculando…|App vinculada|App desvinculada|Conectado|Conecta el Wi-Fi|Clave incorrecta|Tiempo agotado|¿Vincular la app?|Configurar Wi-Fi|Sin conexión',
  pt: 'Pelo app (demo)|Procurar Wi-Fi|Pular|Vincular app (demo)|Desvincular app|Desconectar|Permitir|Agora não|Cancelar|Usar senha de teste|Testar senha errada|Tentar de novo|Mudar rede|Escolher rede|Senha de teste|Procurando…|Emparelhando…|Conectando…|Ativando…|Vinculando…|App vinculado|App desvinculado|Conectado|Conecte ao Wi-Fi|Senha incorreta|Tempo esgotado|Vincular o app?|Configurar Wi-Fi|Sem conexão',
  id: 'Demo pengaturan aplikasi|Cari Wi-Fi|Lewati|Tautkan aplikasi (demo)|Putuskan tautan|Putus koneksi|Izinkan tautan|Nanti|Batal|Gunakan sandi contoh|Coba sandi salah|Coba lagi|Ganti jaringan|Pilih jaringan|Demo sandi|Mencari…|Memasangkan…|Menghubungkan…|Mengaktifkan…|Menautkan…|Ditautkan|Tautan diputus|Terhubung|Hubungkan Wi-Fi dulu|Sandi salah|Waktu habis|Izinkan tautan?|Pengaturan Wi-Fi|Tidak terhubung',
  it: 'Via app (demo)|Cerca Wi-Fi|Salta|Collega app (demo)|Scollega app|Disconnetti|Autorizza|Più tardi|Annulla|Usa password di prova|Prova password errata|Riprova|Cambia rete|Scegli rete|Password di prova|Ricerca…|Abbinamento…|Connessione…|Attivazione…|Collegamento…|App collegata|App scollegata|Connesso|Prima collega il Wi-Fi|Password errata|Tempo scaduto|Collegare l’app?|Configura Wi-Fi|Disconnesso',
  uk: 'Через застосунок (демо)|Пошук Wi-Fi|Пропустити|Прив’язати (демо)|Відв’язати|Від’єднати|Дозволити|Пізніше|Скасувати|Тестовий пароль|Хибний пароль|Повторити|Змінити мережу|Виберіть мережу|Перевірка пароля (демо)|Пошук…|Сполучення…|Під’єднання…|Активація…|Прив’язування…|Прив’язано|Відв’язано|Під’єднано|Під’єднайте Wi-Fi|Хибний пароль|Час вичерпано|Прив’язати застосунок?|Параметри Wi-Fi|Немає з’єднання',
  sv: 'Via app (demo)|Sök Wi-Fi|Hoppa över|Länka app (demo)|Koppla bort app|Koppla från|Tillåt länkning|Senare|Avbryt|Använd testlösenord|Prova fel lösenord|Försök igen|Byt nätverk|Välj nätverk|Lösenordsdemo|Söker…|Parkopplar…|Ansluter…|Aktiverar…|Länkar…|App länkad|App bortkopplad|Ansluten|Anslut till Wi-Fi först|Fel lösenord|Tidsgräns nådd|Länka appen?|Wi-Fi-inställning|Ej ansluten',
  da: 'Via app (demo)|Søg Wi-Fi|Spring over|Tilknyt app (demo)|Fjern tilknytning|Afbryd|Tillad|Senere|Annuller|Brug testadgangskode|Prøv forkert kode|Prøv igen|Skift netværk|Vælg netværk|Adgangskodedemo|Søger…|Parrer…|Opretter forbindelse…|Aktiverer…|Tilknytter…|App tilknyttet|Tilknytning fjernet|Forbundet|Tilslut Wi-Fi først|Forkert adgangskode|Tiden er gået|Tilknyt appen?|Wi-Fi-opsætning|Ikke forbundet',
  pl: 'Przez aplikację (demo)|Szukaj Wi-Fi|Pomiń|Połącz aplikację (demo)|Odłącz aplikację|Rozłącz|Zezwól|Później|Anuluj|Użyj hasła testowego|Spróbuj błędnego hasła|Ponów|Zmień sieć|Wybierz sieć|Test hasła|Wyszukiwanie…|Parowanie…|Łączenie…|Aktywowanie…|Wiązanie…|Powiązano|Odłączono|Połączono|Najpierw połącz Wi-Fi|Błędne hasło|Upłynął limit czasu|Powiązać aplikację?|Ustawienia Wi-Fi|Brak połączenia',
}

export const words = Object.fromEntries(
  Object.entries(rows).map(([code, row]) => {
    const terms = row.split('|')
    return [code, Object.fromEntries(names.map((key, i) => [key, terms[i]]))]
  }),
)

export const calendarWarning = {
  'zh-Hans': '第三方日历将断开，切回本地日历',
  'zh-Hant': '將中斷第三方日曆，切回本機日曆',
  en: 'Linked calendars will disconnect. Local only.',
  ja: 'カレンダー連携を解除し、ローカルに戻ります',
  de: 'Kalender werden getrennt. Nur lokal.',
  th: 'ตัดการเชื่อมต่อปฏิทินอื่นและใช้ปฏิทินเครื่อง',
  ru: 'Останется только местный календарь',
  ko: '외부 캘린더를 끊고 로컬로 전환합니다',
  vi: 'Ngắt các lịch liên kết, chỉ dùng lịch máy',
  fr: 'Agendas dissociés. Retour à l’agenda local.',
  tr: 'Takvimler ayrılır. Yerel takvime dönülür.',
  es: 'Se desconectarán los calendarios externos',
  pt: 'Calendários externos serão desconectados',
  id: 'Kalender lain terputus. Hanya kalender lokal.',
  it: 'I calendari esterni saranno scollegati',
  uk: 'Залишиться тільки місцевий календар',
  sv: 'Länkade kalendrar kopplas från',
  da: 'Tilknyttede kalendere frakobles',
  pl: 'Podłączone kalendarze zostaną odłączone',
}
