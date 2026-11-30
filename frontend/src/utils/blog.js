import { BookOpen, Newspaper, CalendarDays, Tag, Play } from 'lucide-vue-next'
export const blogThemes={
 Artikel:{icon:BookOpen,accent:'#3658FF',tint:'#EEF0FB',cover:'#2C4CA3',description:'Tips, panduan, dan wawasan yang awet dibaca kapan saja.',cta:'Baca Selengkapnya'},
 News:{icon:Newspaper,accent:'#166DAA',tint:'#E6F1F9',cover:'#135E93',description:'Kabar terbaru seputar Tramaverse dan kelas-kelasnya.',cta:'Baca Selengkapnya'},
 Event:{icon:CalendarDays,accent:'#684DF6',tint:'#F0EDFE',cover:'#4A309F',description:'Webinar, workshop, dan kegiatan yang bisa kamu ikuti.',cta:'Lihat Event'},
 Promo:{icon:Tag,accent:'#B87700',tint:'#FFF6DB',cover:'#B87700',description:'Penawaran spesial kelas untuk mengembangkan keterampilanmu.',cta:'Lihat Promo'},
 Video:{icon:Play,accent:'#1F2853',tint:'#E9EAF2',cover:'#1F2853',description:'Tutorial dan rekaman webinar yang bisa ditonton ulang.',cta:'Lihat Video'}
}
export const blogDestination=item=>({name:'NewsEventDetail',params:{newsName:item.name}})
export const blogCategoryRoute=category=>({name:'BlogCategory',params:{category}})
export function blogDate(item){return item.display_date||new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric'}).format(new Date(item.published_on+'T00:00:00'))}
