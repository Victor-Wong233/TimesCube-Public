import { languages, translate } from '../locale/catalog.js'

const labels = {
  pomodoro: '番茄钟',
  stopwatch: '秒表',
  countdown: '倒计时',
  scoreboard: '计分板',
  calendar: '日历',
  unavailable: '服务未连接',
  needDevice: '请先连接设备',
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
}

const codes = Object.keys(languages)
const dictionary = Object.fromEntries(Object.entries(words).map(([key, row]) => [key, row.split('|')]))
export function translator(code) {
  const column = codes.indexOf(code)
  return (key) =>
    symbols[key] ?? (labels[key] ? translate(labels[key], code) : (dictionary[key]?.[column] ?? key))
}
