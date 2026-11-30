import { Pencil } from 'lucide-vue-next'
import { createApp, h } from 'vue'
import AssessmentPlugin from '@/components/AssessmentPlugin.vue'
import translationPlugin from '../translation'
import { call } from 'frappe-ui'
import router from '@/router'
import LessonTaskEditor from '@/components/LessonTaskEditor.vue'
import MiniTaskWorkspace from '@/components/MiniTaskWorkspace.vue'
import MiniTaskResponse from '@/components/MiniTaskResponse.vue'

export class Assignment {
	constructor({ data, api, readOnly, block, config }) {
		this.data = data
		this.api = api
		this.block = block
		this.config = config || {}
		this.readOnly = readOnly
	}

	static get toolbox() {
		const app = createApp({
			render: () =>
				h(Pencil, { size: 18, strokeWidth: 1.5, color: 'black' }),
		})

		const div = document.createElement('div')
		app.mount(div)

		return {
			title: __('Assignment'),
			icon: div.innerHTML,
		}
	}

	static get isReadOnlySupported() {
		return true
	}

	render() {
		this.wrapper = document.createElement('div')
		if (this.data.assignment) {
			this.renderAssignment(this.data.assignment)
		} else if (this.data.select_existing) {
			this.renderAssignmentModal()
		} else {
			this.editTask()
		}
		return this.wrapper
	}

	renderAssignment(assignment) {
		// Mini Task with auto-checked questions: answer inline, checked by the server.
		const course = router.currentRoute.value.params.courseName
		if (this.readOnly && this.data.questions?.length && this.data.task_type !== 'Lab Task' && course && this.block?.id) {
			this.app?.unmount()
			this.wrapper.replaceChildren()
			this.app = createApp(MiniTaskWorkspace, { course, blockId: this.block.id })
			this.app.mount(this.wrapper)
			return
		}
		if (this.readOnly) {
			if (this.data.task_type === 'Lab Task') {
				this.wrapper.replaceChildren()
				// Lab is a separate learning step, never a workspace under the material.
				// Access remains in the ordered course outline and Next navigation.
				return
			}
			this.app?.unmount()
			this.wrapper.replaceChildren()
			this.app=createApp(MiniTaskResponse,{assignment})
			this.app.mount(this.wrapper)
			return
		}
		call('frappe.client.get_value', {
			doctype: 'LMS Assignment',
			filters: {
				name: assignment,
			},
			fieldname: ['title'],
		}).then((data) => {
			this.app?.unmount()
			this.app = null
			this.wrapper.replaceChildren()
			const title = document.createElement('strong')
			title.textContent = `${this.data.task_type || 'Tugas'}: ${data.title}`
			const edit = document.createElement('button')
			edit.type = 'button'; edit.textContent = 'Edit Tugas'
			edit.className = 'ml-4 rounded border px-3 py-2 text-sm'
			edit.onclick = () => this.editTask()
			this.wrapper.className = 'rounded border p-4 mb-4'
			this.wrapper.append(title, edit)
			return
		})
	}

	editTask() {
		if (this.readOnly) return
		this.app?.unmount()
		this.wrapper.replaceChildren()
		this.app = createApp(LessonTaskEditor, {assignmentId:this.data.assignment, course:this.config.course, taskType:this.data.task_type || 'Mini Task', onSaved:({name})=>{this.data.assignment=name;this.block?.dispatchChange();this.renderAssignment(name)},onCancel:()=>{if(this.data.assignment)this.renderAssignment(this.data.assignment);else{const index=this.api.blocks.getBlockIndex(this.block.id);if(index>=0)this.api.blocks.delete(index)}}})
		this.app.use(translationPlugin)
		this.app.mount(this.wrapper)
	}

	renderAssignmentModal() {
		if (this.readOnly) {
			return
		}
		const app = createApp(AssessmentPlugin, {
			type: 'assignment',
			onAddition: (assignment) => {
				this.data.assignment = assignment
				this.block?.dispatchChange()
				this.renderAssignment(assignment)
			},
		})
		app.use(translationPlugin)
		app.use(router)
		this.app = app
		app.mount(this.wrapper)
	}

	save() {
		if (Object.keys(this.data).length === 0) return {}
		return {
			assignment: this.data.assignment,
			task_type: this.data.task_type || 'Mini Task',
		}
	}
	destroy(){this.app?.unmount();this.labApp?.unmount()}
	validate(data){return Boolean(data.assignment)}
}
