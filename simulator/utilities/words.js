import { languages, translate } from '../locale/catalog.js'

const labels = {
  pomodoro: '番茄钟',
  stopwatch: '秒表',
  countdown: '倒计时',
  scoreboard: '计分板',
  calendar: '日历',
  back: '返回',
  confirm: '确认',
  done: '完成',
  hint: '旋转选择   ·   按下确认',
}
const symbols = { previous: '‹', next: '›', minus: '−', plus: '+', google: 'Google', microsoft: 'Microsoft' }

// Same 19 columns as locale/catalog.js, including Simplified Chinese.
export const words = {
  ready:
    'Ready|准备就绪|準備就緒|準備完了|Bereit|พร้อม|Готово|준비 완료|Sẵn sàng|Prêt|Hazır|Listo|Pronto|Siap|Pronto|Готово|Redo|Klar|Gotowe',
  running:
    'Running|运行中|執行中|計測中|Läuft|กำลังทำงาน|Идёт отсчёт|실행 중|Đang chạy|En cours|Çalışıyor|En curso|Em curso|Berjalan|In corso|Триває|Pågår|I gang|W toku',
  task: 'Default task|默认任务|預設任務|標準タスク|Standardaufgabe|งานเริ่มต้น|Основная задача|기본 작업|Tác vụ mặc định|Tâche par défaut|Varsayılan görev|Tarea por defecto|Tarefa padrão|Tugas bawaan|Attività predefinita|Типове завдання|Standarduppgift|Standardopgave|Zadanie domyślne',
  lapsEmpty:
    'Lap times will appear here|计次记录将显示在这里|計次紀錄將顯示在這裡|ラップ記録はここに表示されます|Hier erscheinen die Rundenzeiten|เวลารอบจะแสดงที่นี่|Здесь появятся результаты|여기에 랩 기록이 표시됩니다|Thời gian vòng sẽ xuất hiện tại đây|Les temps des tours s’afficheront ici|Tur süreleri burada görünür|Aquí aparecerán las vueltas|Os tempos aparecerão aqui|Waktu putaran muncul di sini|I tempi appariranno qui|Тут з’являться результати|Varvtider visas här|Omgangstider vises her|Tutaj pojawią się czasy okrążeń',
  start:
    'Start|开始|開始|開始|Start|เริ่ม|Старт|시작|Bắt đầu|Démarrer|Başlat|Iniciar|Iniciar|Mulai|Avvia|Старт|Starta|Start|Start',
  pause:
    'Pause|暂停|暫停|一時停止|Pause|หยุดชั่วคราว|Пауза|일시 정지|Tạm dừng|Pause|Duraklat|Pausar|Pausar|Jeda|Pausa|Пауза|Pausa|Pause|Pauza',
  resume:
    'Resume|继续|繼續|再開|Weiter|ต่อ|Продолжить|계속|Tiếp tục|Reprendre|Sürdür|Continuar|Continuar|Lanjut|Riprendi|Продовжити|Fortsätt|Fortsæt|Wznów',
  paused:
    'Paused|已暂停|已暫停|一時停止中|Pausiert|หยุดชั่วคราว|Пауза|일시 정지됨|Đã tạm dừng|En pause|Duraklatıldı|En pausa|Em pausa|Dijeda|In pausa|Пауза|Pausad|Pauset|Wstrzymano',
  reset:
    'Reset|归零|歸零|リセット|Zurücksetzen|รีเซ็ต|Сброс|초기화|Đặt lại|Réinitialiser|Sıfırla|Reiniciar|Zerar|Atur ulang|Azzera|Скинути|Nollställ|Nulstil|Wyzeruj',
  lap: 'Lap|计次|計次|ラップ|Runde|รอบ|Круг|랩|Vòng|Tour|Tur|Vuelta|Volta|Putaran|Giro|Коло|Varv|Omgang|Okrążenie',
  records:
    'Records|记录|記錄|記録|Runden|บันทึก|Записи|기록|Bản ghi|Relevés|Kayıtlar|Registros|Registos|Catatan|Tempi|Записи|Tider|Tider|Wyniki',
  settings:
    'Settings|设置|設定|設定|Einstellungen|ตั้งค่า|Настройки|설정|Cài đặt|Réglages|Ayarlar|Ajustes|Definições|Pengaturan|Impostazioni|Налаштування|Inställningar|Indstillinger|Ustawienia',
  duration:
    'Duration|时长|時長|時間|Dauer|ระยะเวลา|Время|시간|Thời lượng|Durée|Süre|Duración|Duração|Durasi|Durata|Тривалість|Längd|Varighed|Czas',
  work: 'Focus|专注|專注|集中|Fokus|จดจ่อ|Фокус|집중|Tập trung|Concentration|Odak|Enfoque|Foco|Fokus|Concentrazione|Фокус|Fokus|Fokus|Skupienie',
  short:
    'Short break|短休息|短休息|短い休憩|Kurze Pause|พักสั้น|Короткий отдых|짧은 휴식|Nghỉ ngắn|Petite pause|Kısa mola|Pausa corta|Pausa curta|Rehat singkat|Pausa breve|Коротка перерва|Kort paus|Kort pause|Krótka przerwa',
  long: 'Long break|长休息|長休息|長い休憩|Lange Pause|พักยาว|Долгий отдых|긴 휴식|Nghỉ dài|Longue pause|Uzun mola|Pausa larga|Pausa longa|Rehat panjang|Pausa lunga|Довга перерва|Lång paus|Lang pause|Długa przerwa',
  cycles:
    'Rounds|重复|重複|繰り返し|Runden|จำนวนรอบ|Повторы|반복|Số vòng|Cycles|Tur sayısı|Ciclos|Ciclos|Siklus|Cicli|Повтори|Omgångar|Runder|Cykle',
  focusOnly:
    'Focus only|仅专注|僅專注|集中のみ|Nur Fokus|จดจ่อเท่านั้น|Без перерывов|집중만|Chỉ tập trung|Sans pause|Sadece odak|Sin pausas|Só foco|Fokus saja|Solo lavoro|Без перерв|Bara fokus|Kun fokus|Bez przerw',
  skip: 'Skip|跳过|略過|スキップ|Überspringen|ข้าม|Пропустить|건너뛰기|Bỏ qua|Passer|Atla|Omitir|Saltar|Lewati|Salta|Пропустити|Hoppa över|Spring over|Pomiń',
  aborted:
    'Ended early|提前结束|提前結束|途中終了|Vorzeitig beendet|สิ้นสุดก่อนกำหนด|Завершено досрочно|조기 종료|Kết thúc sớm|Arrêt anticipé|Erken bitti|Fin anticipado|Fim antecipado|Selesai lebih awal|Fine anticipata|Завершено достроково|Avslutad i förtid|Afsluttet tidligt|Zakończono wcześniej',
  cancel:
    'Cancel|取消|取消|キャンセル|Abbrechen|ยกเลิก|Отмена|취소|Hủy|Annuler|İptal|Cancelar|Cancelar|Batal|Annulla|Скасувати|Avbryt|Annuller|Anuluj',
  today:
    'Today|今天|今天|今日|Heute|วันนี้|Сегодня|오늘|Hôm nay|Aujourd’hui|Bugün|Hoy|Hoje|Hari ini|Oggi|Сьогодні|I dag|I dag|Dzisiaj',
  sources:
    'Calendars|日历设置|行事曆設定|カレンダー設定|Kalender|ปฏิทิน|Календари|캘린더 설정|Cài đặt lịch|Calendriers|Takvimler|Calendarios|Calendários|Kalender|Calendari|Календарі|Kalendrar|Kalendere|Kalendarze',
  local:
    'Device|本地日历|本機行事曆|端末のカレンダー|Gerät|บนอุปกรณ์|На устройстве|기기 캘린더|Cục bộ|Appareil|Cihaz|Dispositivo|Dispositivo|Perangkat|Dispositivo|На пристрої|Enhet|Enhed|Urządzenie',
  empty:
    'No events|暂无日程|暫無行程|予定なし|Keine Termine|ไม่มีกิจกรรม|Нет событий|일정 없음|Không có sự kiện|Aucun événement|Etkinlik yok|Sin eventos|Sem eventos|Tidak ada acara|Nessun evento|Немає подій|Inga händelser|Ingen aftaler|Brak wydarzeń',
  meeting:
    'Team meeting|团队例会|團隊例會|定例会議|Teamtreffen|ประชุมทีม|Встреча команды|팀 회의|Họp nhóm|Réunion d’équipe|Ekip toplantısı|Reunión de equipo|Reunião|Rapat tim|Riunione|Нарада|Teammöte|Teammøde|Spotkanie zespołu',
  sport:
    'Workout|健身|健身|運動|Training|ออกกำลังกาย|Тренировка|운동|Tập luyện|Sport|Antrenman|Entrenamiento|Treino|Olahraga|Allenamento|Тренування|Träning|Træning|Trening',
  demo: 'Simulation|模拟演示|模擬演示|デモ|Simulation|จำลอง|Демонстрация|시뮬레이션|Mô phỏng|Simulation|Simülasyon|Simulación|Simulação|Simulasi|Simulazione|Демонстрація|Simulering|Simulering|Symulacja',
  cached:
    'Offline|离线缓存|離線快取|オフライン|Offline|ออฟไลน์|Офлайн|오프라인|Ngoại tuyến|Hors ligne|Çevrimdışı|Sin conexión|Offline|Luring|Offline|Офлайн|Offline|Offline|Offline',
  offline:
    'Connect to Wi-Fi first|请先连接 Wi-Fi|請先連接 Wi-Fi|先に Wi-Fi に接続|Zuerst WLAN verbinden|โปรดเชื่อมต่อ Wi-Fi|Подключите Wi-Fi|먼저 Wi-Fi 연결|Hãy kết nối Wi-Fi|Connectez le Wi-Fi|Önce Wi-Fi bağlantısı kurun|Conecta primero el Wi-Fi|Ligue o Wi-Fi|Hubungkan Wi-Fi dahulu|Connetti prima il Wi-Fi|Підключіть Wi-Fi|Anslut Wi-Fi först|Tilslut Wi-Fi først|Połącz najpierw z Wi-Fi',
  unbound:
    'Link the app first|请先绑定 App|請先綁定 App|先にアプリを連携|Zuerst App verbinden|โปรดเชื่อมโยงแอป|Привяжите приложение|먼저 앱 연동|Liên kết ứng dụng trước|Associez d’abord l’appli|Önce uygulamayı bağlayın|Vincula primero la app|Vincule a aplicação|Tautkan aplikasi dahulu|Collega prima l’app|Прив’яжіть застосунок|Länka appen först|Tilknyt appen først|Najpierw połącz aplikację',
  grant:
    'Allow calendar access?|允许访问日历？|允許存取行事曆？|カレンダーへのアクセスを許可？|Kalenderzugriff erlauben?|อนุญาตให้เข้าถึงปฏิทินไหม|Открыть доступ к календарю?|캘린더 접근 허용?|Cho phép xem lịch?|Autoriser l’accès au calendrier ?|Takvime erişim izni verilsin mi?|¿Permitir acceso al calendario?|Permitir acesso ao calendário?|Izinkan akses kalender?|Consentire l’accesso al calendario?|Дозволити доступ до календаря?|Tillåta kalenderåtkomst?|Tillad adgang til kalender?|Zezwolić na dostęp do kalendarza?',
  allow:
    'Allow|授权|授權|許可|Erlauben|อนุญาต|Разрешить|허용|Cho phép|Autoriser|İzin ver|Permitir|Permitir|Izinkan|Consenti|Дозволити|Tillåt|Tillad|Zezwól',
  linked:
    'Connected|已授权|已授權|許可済み|Verbunden|อนุญาตแล้ว|Подключено|승인됨|Đã kết nối|Connecté|Bağlı|Conectado|Ligado|Terhubung|Collegato|Підключено|Ansluten|Tilsluttet|Połączono',
  unlink:
    'Revoke|解除授权|解除授權|連携を解除|Trennen|ยกเลิกสิทธิ์|Отключить|승인 취소|Hủy quyền|Révoquer|İzni kaldır|Revocar|Revogar|Cabut akses|Revoca|Відкликати|Återkalla|Tilbagekald|Cofnij dostęp',
  unlinked:
    'Access revoked|已解除授权|已解除授權|連携解除済み|Getrennt|ยกเลิกสิทธิ์แล้ว|Доступ отозван|승인 취소됨|Đã hủy quyền|Accès révoqué|İzin kaldırıldı|Acceso revocado|Acesso revogado|Akses dicabut|Accesso revocato|Доступ відкликано|Åtkomst återkallad|Adgang tilbagekaldt|Dostęp cofnięty',
  use: 'Select|使用此日历|使用此行事曆|選択|Auswählen|เลือก|Выбрать|선택|Chọn|Sélectionner|Seç|Seleccionar|Selecionar|Pilih|Scegli|Вибрати|Välj|Vælg|Wybierz',
}

const codes = Object.keys(languages)
const dictionary = Object.fromEntries(Object.entries(words).map(([key, row]) => [key, row.split('|')]))
export function translator(code) {
  const column = codes.indexOf(code)
  return (key) =>
    symbols[key] ?? (labels[key] ? translate(labels[key], code) : (dictionary[key]?.[column] ?? key))
}
