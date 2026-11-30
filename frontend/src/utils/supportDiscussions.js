import {call} from 'frappe-ui'
export const endpoint='lms.lms.participant_discussions.'
export const supportCall=(method,args={})=>call(endpoint+method,args)
export const types=[
 {key:'material',label:'Pertanyaan materi',short:'Materi',description:'Bingung dengan isi lesson, video, kuis, atau lab.',color:'#3d5afe',tint:'#e8ecff'},
 {key:'error',label:'Laporan error',short:'Error',description:'Ada yang tidak berjalan: mesin lab, video, kuis, pembayaran, atau akun.',color:'#dc2626',tint:'#feeeee'},
 {key:'feedback',label:'Masukan',short:'Masukan',description:'Saran perbaikan materi, fitur, atau tampilan TramaVerse.',color:'#008577',tint:'#e1f5f1'},
]
export const kindFor=key=>types.find(t=>t.key===key)||types[0]
export const statusLabel=status=>({closed:'Selesai',replied:'Dibalas',waiting:'Menunggu balasan'}[status]||'Menunggu balasan')
export function lessonLink(ctx){return ctx?.course&&ctx?.lesson_index?{name:'Lesson',params:{courseName:ctx.course,chapterNumber:ctx.lesson_index.split('-')[0],lessonNumber:ctx.lesson_index.split('-')[1]}}:null}
export function timeLabel(value){
 if(!value)return ''
 const date=new Date(value.replace(' ','T')); const minutes=Math.max(0,Math.floor((Date.now()-date.getTime())/60000))
 if(minutes<1)return 'Baru saja';if(minutes<60)return `${minutes} menit lalu`;if(minutes<1440)return `${Math.floor(minutes/60)} jam lalu`
 return date.toLocaleDateString('id-ID',{day:'numeric',month:'short'})
}
export async function uploadAttachments(files){
 const result=[]
 for(const file of files){
  if(!['image/png','image/jpeg','application/pdf'].includes(file.type)||file.size>5*1024*1024)throw new Error('Gunakan PNG, JPG, atau PDF maksimal 5 MB.')
  const form=new FormData();form.append('file',file);form.append('is_private','1')
  const response=await fetch('/api/method/upload_file',{method:'POST',headers:{'X-Frappe-CSRF-Token':window.csrf_token||''},body:form})
  const data=await response.json();if(!response.ok||!data.message?.name)throw new Error('Lampiran gagal diunggah. Silakan coba lagi.')
  result.push(data.message.name)
 }
 return result
}
export const errorText=e=>e?.messages?.[0]||e?.message||'Permintaan gagal. Silakan coba lagi.'
