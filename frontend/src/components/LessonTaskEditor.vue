<template>
	<div class="lesson-task-editor" @keydown.stop><h3>{{ assignmentId ? 'Edit' : 'Tambah' }} {{ taskType }}</h3><p v-if="loading">Memuat tugas…</p><template v-else><label>Judul tugas<input v-model="task.title" /></label><div>Instruksi tugas<RichTextEditor :content="task.question" @change="task.question=$event" :editable="true" :fixedMenu="true" editorClass="prose-sm min-h-[120px] bg-white p-3 border rounded-md" /></div><label>Jenis jawaban<select v-model="task.type"><option v-for="type in ['Text','Document','PDF','URL','Image']" :key="type">{{ type }}</option></select></label><p v-if="error" role="alert">{{ error }}</p><div><button type="button" :disabled="saving" @click="save">{{ saving?'Menyimpan…':'Simpan Tugas' }}</button><button type="button" @click="$emit('cancel')">Batal</button></div></template></div>
</template>
<script setup>
import {onMounted,reactive,ref} from 'vue'
import {call} from 'frappe-ui'
import RichTextEditor from '@/components/RichTextEditor.vue'
const props=defineProps({assignmentId:String,course:String,taskType:{type:String,default:'Mini Task'}})
const emit=defineEmits(['saved','cancel'])
const task=reactive({title:'',question:'',type:'Text',course:props.course||''}),loading=ref(false),saving=ref(false),error=ref('')
onMounted(async()=>{if(!props.assignmentId)return;loading.value=true;try{const doc=await call('frappe.client.get',{doctype:'LMS Assignment',name:props.assignmentId});Object.assign(task,{title:doc.title,question:doc.question,type:doc.type,course:doc.course})}catch{error.value='Tugas belum dapat dimuat.'}finally{loading.value=false}})
async function save(){if(saving.value)return;if(!task.title.trim()||!task.question.trim()){error.value='Judul dan instruksi tugas wajib diisi.';return}saving.value=true;error.value='';try{const result=props.assignmentId?await call('frappe.client.set_value',{doctype:'LMS Assignment',name:props.assignmentId,fieldname:{...task}}):await call('frappe.client.insert',{doc:{doctype:'LMS Assignment',...task}});emit('saved',{name:result.name||props.assignmentId,title:task.title})}catch(e){error.value=e.messages?.[0]||'Tugas belum berhasil disimpan.'}finally{saving.value=false}}
</script>
<style>
.lesson-task-editor{padding:18px;border:1px solid #dfe4f2;border-radius:12px;background:#f8faff;font:14px/1.7 Arial,sans-serif}.lesson-task-editor h3{font-weight:700;margin-bottom:12px}.lesson-task-editor label{display:block;margin:10px 0}.lesson-task-editor input,.lesson-task-editor textarea,.lesson-task-editor select{display:block;width:100%;padding:9px;border:1px solid #cdd5e5;border-radius:8px;background:white}.lesson-task-editor button{padding:9px 14px;border-radius:8px;margin:8px 10px 0 0;background:#355bfb;color:white}
</style>
