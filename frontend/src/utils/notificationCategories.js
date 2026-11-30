import {Info,BookOpen,Tag,CheckCircle2,AlarmClock,ShieldAlert} from 'lucide-vue-next'
export const notificationCategories=[
 {key:'Info',title:'Informasi & Update',icon:Info,color:'#3478ff',tint:'#eaf2ff',description:'Pengumuman platform, berita, artikel, dan video edukasi.',examples:'Pengumuman · News · Artikel · Video'},
 {key:'Learning',title:'Pembelajaran',icon:BookOpen,color:'#8751ff',tint:'#f2ebff',description:'Course, lesson, quiz, mini task, task lab, progres belajar, dan sertifikat.',examples:'Course · Lesson · Quiz · Mini Task · Task Lab · Sertifikat'},
 {key:'Promotion',title:'Promo & Event',icon:Tag,color:'#f66b00',tint:'#fff0e6',description:'Diskon course, voucher, bundle, webinar, workshop, dan event terbaru.',examples:'Promo · Voucher · Event · Webinar · Workshop'},
 {key:'Success',title:'Berhasil',icon:CheckCircle2,color:'#16975b',tint:'#e6f7ee',description:'Pembayaran berhasil, course selesai, dan sertifikat diterbitkan.',examples:'Pembayaran Berhasil · Course Selesai · Sertifikat Terbit'},
 {key:'Reminder',title:'Pengingat & Peringatan',icon:AlarmClock,color:'#d58a00',tint:'#fff5de',description:'Deadline tugas, pengingat belajar, pembayaran tertunda, dan masa akses hampir habis.',examples:'Pengingat Belajar · Deadline · Pembayaran Pending · Akses Berakhir'},
 {key:'Security',title:'Keamanan & Masalah',icon:ShieldAlert,color:'#e92c3e',tint:'#ffedef',description:'Login mencurigakan, perubahan password, dan masalah penting pada akun.',examples:'Login Baru · Perubahan Password · Aktivitas Mencurigakan · Error Akun'},
]
export const notificationKind=category=>notificationCategories.find(c=>c.key===category)||notificationCategories[0]
